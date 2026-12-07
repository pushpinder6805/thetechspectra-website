import { NextRequest } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@db/index";
import { getServerSession } from "@lib/auth";
import { getStripe } from "@lib/stripe";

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
  const requestedOrgId = typeof body.organizationId === "string" ? body.organizationId : null;
  const targetOrgIds =
    requestedOrgId && orgIds.includes(requestedOrgId) ? [requestedOrgId] : orgIds;

  const [subWithCustomer] = await db
    .select()
    .from(schema.subscriptions)
    .where(inArray(schema.subscriptions.organizationId, targetOrgIds))
    .limit(1);

  const [orderWithCustomer] = !subWithCustomer?.stripeCustomerId
    ? await db
        .select()
        .from(schema.orders)
        .where(
          and(
            inArray(schema.orders.organizationId, targetOrgIds),
            eq(schema.orders.status, "paid"),
          ),
        )
        .limit(1)
    : [];

  const stripeCustomerId =
    subWithCustomer?.stripeCustomerId || orderWithCustomer?.stripeCustomerId;

  if (!stripeCustomerId) {
    return Response.json(
      {
        error:
          "No Stripe billing profile is linked to this account yet. Contact support if you need invoice updates.",
      },
      { status: 404 },
    );
  }

  const stripe = getStripe();
  const portal = await stripe.billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${request.nextUrl.origin}/dashboard?tab=billing`,
  });

  return Response.json({ url: portal.url });
}
