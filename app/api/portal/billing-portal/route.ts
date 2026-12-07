import { NextRequest } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@db/index";
import { getServerSession } from "@lib/auth";
import { cancelPayPalSubscription, getPayPalAutopayPortalUrl } from "@lib/paypal";
import { getAgencyNotificationEmail, sendTransactionalEmail } from "@lib/mailer";
import { recordAuditLog } from "@lib/workflows";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const sessionData = await getServerSession();
  if (!sessionData) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const memberships = await db
    .select()
    .from(schema.organizationMembers)
    .where(eq(schema.organizationMembers.userId, sessionData.user.id));

  const orgIds = memberships.map((m) => m.organizationId);
  if (orgIds.length === 0) {
    return Response.json({ error: "No billing account found." }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const action = typeof body.action === "string" ? body.action : "open_autopay";

  if (action === "cancel_subscription") {
    const subId = typeof body.subscriptionId === "string" ? body.subscriptionId : "";
    const reason =
      typeof body.reason === "string" && body.reason.trim()
        ? body.reason.trim()
        : "Customer requested cancellation via portal";

    if (!subId) {
      return Response.json(
        { error: "Missing subscription ID." },
        { status: 400 },
      );
    }

    const [sub] = await db
      .select()
      .from(schema.subscriptions)
      .where(
        and(
          eq(schema.subscriptions.id, subId),
          inArray(schema.subscriptions.organizationId, orgIds),
        ),
      )
      .limit(1);

    if (!sub || !sub.paypalSubscriptionId) {
      return Response.json(
        { error: "Active PayPal subscription not found for your account." },
        { status: 404 },
      );
    }

    await cancelPayPalSubscription(sub.paypalSubscriptionId, reason);

    await db
      .update(schema.subscriptions)
      .set({
        status: "cancelled",
        cancelAtPeriodEnd: true,
        updatedAt: new Date(),
      })
      .where(eq(schema.subscriptions.id, sub.id));

    await recordAuditLog({
      actorUserId: sessionData.user.id,
      organizationId: sub.organizationId,
      entityType: "subscription",
      entityId: sub.paypalSubscriptionId,
      action: "subscription_cancelled_by_customer",
      metadata: { reason },
    });

    await sendTransactionalEmail({
      to: getAgencyNotificationEmail(),
      subject: `[Customer Cancelled PayPal Plan] ${sub.paypalSubscriptionId}`,
      text: `Customer ${sessionData.user.email} cancelled PayPal subscription ${sub.paypalSubscriptionId}. Reason: ${reason}. Please prepare handover deliverables and remove Manager access promptly.`,
    });

    return Response.json({
      cancelled: true,
      subscriptionId: sub.id,
      status: "cancelled",
    });
  }

  return Response.json({
    url: getPayPalAutopayPortalUrl(),
  });
}
