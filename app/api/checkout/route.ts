import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { ensureCatalogSeeded } from "@db/seed";
import { getStripe } from "@lib/stripe";
import { getServerSession } from "@lib/auth";
import { ADDONS, getPackageBySlug } from "@lib/catalog";
import { fulfillPaidOrderFromStripe, generateCode, recordAuditLog } from "@lib/workflows";

export const runtime = "nodejs";

const checkoutSchema = z.object({
  packageSlug: z.enum(["business-launch", "business-optimize", "business-growth"]),
  countryCode: z.enum(["US", "CA"]),
  businessType: z.enum(["storefront", "service_area", "hybrid", "online_only"]),
  currentNeed: z
    .enum([
      "not_listed",
      "poor_visibility",
      "verification_issue",
      "suspended",
      "monthly_management",
    ])
    .optional()
    .default("poor_visibility"),
  contactName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().default(""),
  businessName: z.string().trim().min(2).max(160),
  addressLine1: z.string().trim().min(2).max(200),
  city: z.string().trim().min(2).max(120),
  stateProvince: z.string().trim().min(2).max(120),
  postalCode: z.string().trim().min(2).max(30),
  websiteUrl: z.string().trim().max(300).optional().default(""),
  mapsUrl: z.string().trim().max(500).optional().default(""),
  addonSlugs: z.array(z.string()).optional().default([]),
  termsAccepted: z.literal(true),
  authorizationAccepted: z.literal(true),
  attribution: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        {
          error:
            "Please complete all required billing fields and accept the terms and written authorization.",
        },
        { status: 400 },
      );
    }

    const input = parsed.data;
    if (input.businessType === "online_only") {
      return Response.json(
        {
          error:
            "Online-only businesses are generally ineligible for Google Business Profile. Please book a consultation or choose Website Local SEO.",
        },
        { status: 400 },
      );
    }

    const pkg = getPackageBySlug(input.packageSlug);
    if (!pkg || pkg.billingType === "custom") {
      return Response.json(
        { error: "Selected package requires a custom consultation quote." },
        { status: 400 },
      );
    }

    const price = pkg.prices[input.countryCode];
    const currency = price.currency;
    let subtotalCents = price.amountCents;

    const selectedAddons =
      pkg.billingType === "one_time"
        ? ADDONS.filter(
            (a) =>
              input.addonSlugs.includes(a.slug) &&
              a.billingType === "one_time" &&
              a.priceUsdCents !== null &&
              a.priceCadCents !== null,
          )
        : [];

    for (const addon of selectedAddons) {
      subtotalCents +=
        currency === "CAD" ? addon.priceCadCents! : addon.priceUsdCents!;
    }

    const db = getDb();
    await ensureCatalogSeeded();
    const sessionData = await getServerSession();
    const orderCode = generateCode("ORD-2026");

    const [order] = await db
      .insert(schema.orders)
      .values({
        orderCode,
        userId: sessionData?.user?.id || null,
        status: "pending",
        countryCode: input.countryCode,
        currency,
        subtotalCents,
        taxCents: 0,
        totalCents: subtotalCents,
        billingDetails: {
          contactName: input.contactName,
          email: input.email.toLowerCase(),
          phone: input.phone,
          businessName: input.businessName,
          businessType: input.businessType,
          currentNeed: input.currentNeed,
          addressLine1: input.addressLine1,
          city: input.city,
          stateProvince: input.stateProvince,
          postalCode: input.postalCode,
          websiteUrl: input.websiteUrl,
          mapsUrl: input.mapsUrl,
          attribution: input.attribution || {},
        },
        termsAcceptedAt: new Date(),
        authorizationAcceptedAt: new Date(),
        termsVersion: "2026-12",
      })
      .returning();

    await db.insert(schema.orderItems).values({
      orderId: order.id,
      packageSlug: pkg.slug,
      packageVersion: 1,
      packageName: pkg.name,
      billingType: pkg.billingType,
      unitAmountCents: price.amountCents,
      quantity: 1,
      snapshotInclusions: pkg.deliverables,
      snapshotExclusions: pkg.exclusions,
    });

    for (const addon of selectedAddons) {
      const addonAmount =
        currency === "CAD" ? addon.priceCadCents! : addon.priceUsdCents!;
      await db.insert(schema.orderItems).values({
        orderId: order.id,
        packageSlug: addon.slug,
        packageVersion: 1,
        packageName: addon.name,
        billingType: "one_time",
        unitAmountCents: addonAmount,
        quantity: 1,
        snapshotInclusions: [addon.description],
        snapshotExclusions: [],
      });
    }

    const origin = request.nextUrl.origin;
    const stripe = getStripe();
    const lineItems: any[] = [
      {
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: `${pkg.name} (${input.countryCode})`,
            description: `${pkg.tagline} — ${input.businessName}`,
          },
          unit_amount: price.amountCents,
          ...(pkg.billingType === "recurring"
            ? { recurring: { interval: "month" as const } }
            : {}),
        },
        quantity: 1,
      },
      ...selectedAddons.map((addon) => ({
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: addon.name,
            description: addon.description,
          },
          unit_amount:
            currency === "CAD" ? addon.priceCadCents! : addon.priceUsdCents!,
        },
        quantity: 1,
      })),
    ];

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: pkg.billingType === "recurring" ? "subscription" : "payment",
      customer_email: input.email.toLowerCase(),
      line_items: lineItems,
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout?cancelled=1&package=${pkg.slug}&country=${input.countryCode}`,
      metadata: {
        orderId: order.id,
        orderCode,
        packageSlug: pkg.slug,
        countryCode: input.countryCode,
      },
      ...(pkg.billingType === "recurring"
        ? {
            subscription_data: {
              metadata: {
                orderId: order.id,
                orderCode,
                packageSlug: pkg.slug,
              },
            },
          }
        : {}),
    });

    await db
      .update(schema.orders)
      .set({ stripeCheckoutSessionId: checkoutSession.id })
      .where(eq(schema.orders.id, order.id));

    await recordAuditLog({
      actorUserId: sessionData?.user?.id || null,
      entityType: "order",
      entityId: order.id,
      action: "checkout_session_created",
      metadata: { orderCode, stripeSessionId: checkoutSession.id },
    });

    return Response.json({
      checkoutUrl: checkoutSession.url,
      orderCode,
    });
  } catch (error) {
    console.error("Checkout creation error:", error);
    return Response.json(
      { error: "Unable to initialize Stripe Checkout. Please verify configuration or try again." },
      { status: 500 },
    );
  }
}

/**
 * Authoritative server-side verification for /checkout/success:
 * Never trusts query params alone—verifies payment_status directly with Stripe API
 * and fulfills idempotently if webhook delivery is still in flight.
 */
export async function GET(request: NextRequest) {
  try {
    const sessionId = request.nextUrl.searchParams.get("session_id");
    if (!sessionId) {
      return Response.json({ error: "Missing session_id" }, { status: 400 });
    }

    const db = getDb();
    const stripe = getStripe();
    const stripeSession = await stripe.checkout.sessions.retrieve(sessionId);

    const orderId = stripeSession.metadata?.orderId;
    if (!orderId) {
      return Response.json({ error: "Order metadata not found" }, { status: 404 });
    }

    let [order] = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, orderId))
      .limit(1);

    if (!order) {
      return Response.json({ error: "Order not found" }, { status: 404 });
    }

    if (stripeSession.payment_status === "paid" && order.status !== "paid") {
      await fulfillPaidOrderFromStripe({
        orderId: order.id,
        stripeCustomerId:
          typeof stripeSession.customer === "string"
            ? stripeSession.customer
            : stripeSession.customer?.id || null,
        stripePaymentIntentId:
          typeof stripeSession.payment_intent === "string"
            ? stripeSession.payment_intent
            : null,
        stripeSubscriptionId:
          typeof stripeSession.subscription === "string"
            ? stripeSession.subscription
            : null,
        amountPaidCents: stripeSession.amount_total,
        currency: stripeSession.currency,
      });

      [order] = await db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.id, orderId))
        .limit(1);
    }

    const [project] = await db
      .select({
        id: schema.projects.id,
        projectCode: schema.projects.projectCode,
        title: schema.projects.title,
        status: schema.projects.status,
      })
      .from(schema.projects)
      .where(eq(schema.projects.orderId, order.id))
      .limit(1);

    const billing = (order.billingDetails || {}) as Record<string, any>;

    return Response.json({
      orderCode: order.orderCode,
      status: order.status,
      stripePaymentStatus: stripeSession.payment_status,
      currency: order.currency,
      totalCents: order.totalCents,
      email: billing.email || "",
      businessName: billing.businessName || "",
      project: project || null,
    });
  } catch (error) {
    console.error("Checkout verification error:", error);
    return Response.json(
      { error: "Unable to verify payment status right now." },
      { status: 500 },
    );
  }
}
