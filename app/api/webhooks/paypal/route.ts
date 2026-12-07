import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@db/index";
import {
  capturePayPalOrder,
  getPayPalOrder,
  getPayPalSubscription,
  payPalValueToCents,
  verifyPayPalWebhookSignature,
} from "@lib/paypal";
import { fulfillPaidOrder, recordAuditLog } from "@lib/workflows";
import { sendTransactionalEmail, getAgencyNotificationEmail } from "@lib/mailer";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  let event: Record<string, any>;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const verified = await verifyPayPalWebhookSignature({
    headers: request.headers,
    webhookEvent: event,
  });

  if (!verified) {
    console.error("PayPal webhook signature verification failed.");
    return Response.json({ error: "Invalid PayPal signature" }, { status: 400 });
  }

  const eventId = String(event.id || "");
  const eventType = String(event.event_type || "");
  if (!eventId || !eventType) {
    return Response.json({ error: "Malformed PayPal event" }, { status: 400 });
  }

  const db = getDb();

  // Persist event with unique providerEventId for idempotency
  const existing = await db
    .select()
    .from(schema.webhookEvents)
    .where(eq(schema.webhookEvents.providerEventId, eventId))
    .limit(1);

  if (existing.length > 0 && existing[0].status === "processed") {
    return Response.json({ received: true, duplicate: true });
  }

  if (existing.length === 0) {
    await db
      .insert(schema.webhookEvents)
      .values({
        provider: "paypal",
        providerEventId: eventId,
        eventType,
        idempotencyKey: eventId,
        status: "received",
        payload: event,
      })
      .onConflictDoNothing();
  }

  try {
    const resource = (event.resource || {}) as Record<string, any>;

    switch (eventType) {
      case "CHECKOUT.ORDER.APPROVED": {
        const paypalOrderId = resource.id ? String(resource.id) : "";
        if (paypalOrderId) {
          const captured = await capturePayPalOrder(paypalOrderId);
          if (captured.status === "COMPLETED") {
            let orderId = captured.customOrderId;
            if (!orderId) {
              const [ord] = await db
                .select({ id: schema.orders.id })
                .from(schema.orders)
                .where(eq(schema.orders.paypalOrderId, paypalOrderId))
                .limit(1);
              orderId = ord?.id || null;
            }
            if (orderId) {
              await fulfillPaidOrder({
                orderId,
                payerId: captured.payerId,
                transactionId: captured.captureId || paypalOrderId,
                paypalOrderId,
                amountPaidCents: captured.amountCents,
                currency: captured.currency,
              });
            }
          }
        }
        break;
      }

      case "PAYMENT.CAPTURE.COMPLETED": {
        const captureId = resource.id ? String(resource.id) : null;
        const relatedOrderId = resource.supplementary_data?.related_ids?.order_id
          ? String(resource.supplementary_data.related_ids.order_id)
          : null;
        let orderId: string | null = resource.custom_id
          ? String(resource.custom_id)
          : null;

        if (!orderId && relatedOrderId) {
          const [ord] = await db
            .select({ id: schema.orders.id })
            .from(schema.orders)
            .where(eq(schema.orders.paypalOrderId, relatedOrderId))
            .limit(1);
          orderId = ord?.id || null;
        }

        if (orderId) {
          const ppOrder = relatedOrderId
            ? await getPayPalOrder(relatedOrderId).catch(() => null)
            : null;
          await fulfillPaidOrder({
            orderId,
            payerId: ppOrder?.payerId || null,
            transactionId: captureId || relatedOrderId,
            paypalOrderId: relatedOrderId,
            amountPaidCents: payPalValueToCents(resource.amount?.value),
            currency: resource.amount?.currency_code || null,
          });
        }
        break;
      }

      case "PAYMENT.CAPTURE.REFUNDED": {
        const relatedOrderId = resource.supplementary_data?.related_ids?.order_id
          ? String(resource.supplementary_data.related_ids.order_id)
          : null;
        const orderIdFromCustom = resource.custom_id
          ? String(resource.custom_id)
          : null;

        if (orderIdFromCustom) {
          await db
            .update(schema.orders)
            .set({ status: "refunded", updatedAt: new Date() })
            .where(eq(schema.orders.id, orderIdFromCustom));
        } else if (relatedOrderId) {
          await db
            .update(schema.orders)
            .set({ status: "refunded", updatedAt: new Date() })
            .where(eq(schema.orders.paypalOrderId, relatedOrderId));
        }
        await recordAuditLog({
          entityType: "payment",
          entityId: String(resource.id || eventId),
          action: "paypal_capture_refunded",
          metadata: { relatedOrderId, orderIdFromCustom },
        });
        break;
      }

      case "BILLING.SUBSCRIPTION.ACTIVATED": {
        const subId = resource.id ? String(resource.id) : "";
        if (subId) {
          const sub = await getPayPalSubscription(subId).catch(() => null);
          let orderId = sub?.customOrderId || (resource.custom_id ? String(resource.custom_id) : null);
          if (!orderId) {
            const [ord] = await db
              .select({ id: schema.orders.id })
              .from(schema.orders)
              .where(eq(schema.orders.paypalOrderId, subId))
              .limit(1);
            orderId = ord?.id || null;
          }
          if (orderId) {
            await fulfillPaidOrder({
              orderId,
              payerId: sub?.payerId || null,
              transactionId: `${subId}-activation`,
              paypalOrderId: subId,
              subscriptionId: subId,
              paypalPlanId: sub?.planId || (resource.plan_id ? String(resource.plan_id) : null),
              nextBillingTime: sub?.nextBillingTime || null,
              amountPaidCents: sub?.lastPaymentAmountCents ?? null,
              currency: sub?.lastPaymentCurrency ?? null,
            });
          }
        }
        break;
      }

      case "PAYMENT.SALE.COMPLETED": {
        const subId = resource.billing_agreement_id
          ? String(resource.billing_agreement_id)
          : "";
        if (subId) {
          const sub = await getPayPalSubscription(subId).catch(() => null);
          await db
            .update(schema.subscriptions)
            .set({
              status: "active",
              currentPeriodStart: new Date(),
              currentPeriodEnd: sub?.nextBillingTime || undefined,
              updatedAt: new Date(),
            })
            .where(eq(schema.subscriptions.paypalSubscriptionId, subId));
        }
        break;
      }

      case "BILLING.SUBSCRIPTION.PAYMENT.FAILED": {
        const subId = resource.id ? String(resource.id) : "";
        if (subId) {
          await db
            .update(schema.subscriptions)
            .set({ status: "past_due", updatedAt: new Date() })
            .where(eq(schema.subscriptions.paypalSubscriptionId, subId));

          const email = resource.subscriber?.email_address
            ? String(resource.subscriber.email_address)
            : "";
          if (email) {
            await sendTransactionalEmail({
              to: email,
              subject: "Action needed: PayPal subscription renewal failed",
              text: "Your monthly Business Growth PayPal payment could not be processed. Please update your PayPal funding method in your Billing tab or PayPal Autopay settings to avoid service interruption.",
            });
          }
        }
        break;
      }

      case "BILLING.SUBSCRIPTION.CANCELLED":
      case "BILLING.SUBSCRIPTION.SUSPENDED":
      case "BILLING.SUBSCRIPTION.EXPIRED": {
        const subId = resource.id ? String(resource.id) : "";
        if (subId) {
          const mappedStatus =
            eventType === "BILLING.SUBSCRIPTION.SUSPENDED" ? "paused" : "cancelled";
          await db
            .update(schema.subscriptions)
            .set({
              status: mappedStatus,
              cancelAtPeriodEnd: mappedStatus === "cancelled",
              updatedAt: new Date(),
            })
            .where(eq(schema.subscriptions.paypalSubscriptionId, subId));

          await recordAuditLog({
            entityType: "subscription",
            entityId: subId,
            action: "subscription_cancelled_handover_required",
            metadata: { eventType },
          });
          await sendTransactionalEmail({
            to: getAgencyNotificationEmail(),
            subject: `[Subscription ${mappedStatus}] ${subId} — Handover & Access Removal Required`,
            text: `PayPal subscription ${subId} changed state (${eventType}). Please prepare final deliverables handover and remove agency Google Business Profile Manager access promptly.`,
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
      .where(eq(schema.webhookEvents.providerEventId, eventId));

    return Response.json({ received: true });
  } catch (err: any) {
    console.error("PayPal webhook processing error:", err);
    await db
      .update(schema.webhookEvents)
      .set({
        status: "failed",
        errorMessage: err?.message || "Processing failed",
      })
      .where(eq(schema.webhookEvents.providerEventId, eventId));

    return Response.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
