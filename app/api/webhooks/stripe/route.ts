import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { getDb, schema } from "@db/index";
import { getStripe } from "@lib/stripe";
import { fulfillPaidOrderFromStripe, recordAuditLog } from "@lib/workflows";
import { sendTransactionalEmail, getAgencyNotificationEmail } from "@lib/mailer";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");

  if (!webhookSecret || !signature) {
    return Response.json(
      { error: "Missing webhook signature or configuration." },
      { status: 400 },
    );
  }

  const rawBody = await request.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err: any) {
    console.error("Stripe webhook signature verification failed:", err?.message);
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  const db = getDb();

  // Persist event with unique providerEventId for idempotency (PDF Page 14)
  const existing = await db
    .select()
    .from(schema.webhookEvents)
    .where(eq(schema.webhookEvents.providerEventId, event.id))
    .limit(1);

  if (existing.length > 0 && existing[0].status === "processed") {
    return Response.json({ received: true, duplicate: true });
  }

  if (existing.length === 0) {
    await db
      .insert(schema.webhookEvents)
      .values({
        provider: "stripe",
        providerEventId: event.id,
        eventType: event.type,
        idempotencyKey: event.request?.idempotency_key || event.id,
        status: "received",
        payload: event as unknown as Record<string, unknown>,
      })
      .onConflictDoNothing();
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const sessionObj = event.data.object as Stripe.Checkout.Session;
        const orderId = sessionObj.metadata?.orderId;
        if (orderId && sessionObj.payment_status === "paid") {
          await fulfillPaidOrderFromStripe({
            orderId,
            stripeCustomerId:
              typeof sessionObj.customer === "string"
                ? sessionObj.customer
                : sessionObj.customer?.id || null,
            stripePaymentIntentId:
              typeof sessionObj.payment_intent === "string"
                ? sessionObj.payment_intent
                : null,
            stripeSubscriptionId:
              typeof sessionObj.subscription === "string"
                ? sessionObj.subscription
                : null,
            amountPaidCents: sessionObj.amount_total,
            currency: sessionObj.currency,
          });
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const inv = event.data.object as Stripe.Invoice & { subscription?: string | null };
        const subId = typeof inv.subscription === "string" ? inv.subscription : null;
        if (subId) {
          await db
            .update(schema.subscriptions)
            .set({
              status: "active",
              currentPeriodStart: inv.period_start
                ? new Date(inv.period_start * 1000)
                : undefined,
              currentPeriodEnd: inv.period_end
                ? new Date(inv.period_end * 1000)
                : undefined,
              updatedAt: new Date(),
            })
            .where(eq(schema.subscriptions.stripeSubscriptionId, subId));
        }
        break;
      }

      case "invoice.payment_failed": {
        const inv = event.data.object as Stripe.Invoice & { subscription?: string | null };
        const subId = typeof inv.subscription === "string" ? inv.subscription : null;
        if (subId) {
          await db
            .update(schema.subscriptions)
            .set({ status: "past_due", updatedAt: new Date() })
            .where(eq(schema.subscriptions.stripeSubscriptionId, subId));

          if (inv.customer_email) {
            await sendTransactionalEmail({
              to: inv.customer_email,
              subject: "Action needed: subscription renewal payment failed",
              text: "Your monthly Business Growth renewal payment could not be processed. Please update your payment method in the Billing tab of your client portal to avoid service interruption.",
            });
          }
        }
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription & {
          current_period_start?: number;
          current_period_end?: number;
        };
        const mappedStatus =
          sub.status === "active"
            ? "active"
            : sub.status === "past_due"
              ? "past_due"
              : sub.status === "paused"
                ? "paused"
                : "cancelled";

        await db
          .update(schema.subscriptions)
          .set({
            status: mappedStatus,
            cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
            currentPeriodStart: sub.current_period_start
              ? new Date(sub.current_period_start * 1000)
              : undefined,
            currentPeriodEnd: sub.current_period_end
              ? new Date(sub.current_period_end * 1000)
              : undefined,
            updatedAt: new Date(),
          })
          .where(eq(schema.subscriptions.stripeSubscriptionId, sub.id));

        if (event.type === "customer.subscription.deleted") {
          await recordAuditLog({
            entityType: "subscription",
            entityId: sub.id,
            action: "subscription_cancelled_handover_required",
          });
          await sendTransactionalEmail({
            to: getAgencyNotificationEmail(),
            subject: `[Subscription Cancelled] ${sub.id} — Handover & Access Removal Required`,
            text: `Stripe subscription ${sub.id} was cancelled. Please prepare final deliverables handover and remove agency GBP Manager access promptly.`,
          });
        }
        break;
      }

      default:
        break;
    }

    await db
      .update(schema.webhookEvents)
      .set({ status: "processed", processedAt: new Date() })
      .where(eq(schema.webhookEvents.providerEventId, event.id));

    return Response.json({ received: true });
  } catch (err: any) {
    console.error("Stripe webhook processing error:", err);
    await db
      .update(schema.webhookEvents)
      .set({
        status: "failed",
        errorMessage: err?.message || "Processing failed",
      })
      .where(eq(schema.webhookEvents.providerEventId, event.id));

    return Response.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
