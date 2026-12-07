import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { ensureCatalogSeeded } from "@db/seed";
import {
  capturePayPalOrder,
  createPayPalOrder,
  createPayPalSubscription,
  ensurePayPalGrowthPlan,
  getPayPalOrder,
  getPayPalSubscription,
  isPayPalConfigured,
} from "@lib/paypal";
import { getServerSession } from "@lib/auth";
import { ADDONS, getPackageBySlug } from "@lib/catalog";
import { fulfillPaidOrder, generateCode, recordAuditLog } from "@lib/workflows";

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

    if (!isPayPalConfigured()) {
      return Response.json(
        {
          error:
            "PayPal checkout is currently offline while merchant credentials are being finalized. Please book a free consultation or try again shortly.",
        },
        { status: 503 },
      );
    }

    const price = pkg.prices[input.countryCode];
    const currency = price.currency as "USD" | "CAD";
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
    const cancelUrl = `${origin}/checkout?cancelled=1&package=${pkg.slug}&country=${input.countryCode}`;

    if (pkg.billingType === "recurring") {
      const planId = await ensurePayPalGrowthPlan(currency, price.amountCents);
      const returnUrl = `${origin}/checkout/success?order_code=${encodeURIComponent(orderCode)}&flow=subscription`;
      const subscription = await createPayPalSubscription({
        planId,
        orderId: order.id,
        orderCode,
        subscriberName: input.contactName,
        subscriberEmail: input.email.toLowerCase(),
        returnUrl,
        cancelUrl,
      });

      await db
        .update(schema.orders)
        .set({ paypalOrderId: subscription.paypalSubscriptionId })
        .where(eq(schema.orders.id, order.id));

      await recordAuditLog({
        actorUserId: sessionData?.user?.id || null,
        entityType: "order",
        entityId: order.id,
        action: "paypal_subscription_created",
        metadata: {
          orderCode,
          paypalSubscriptionId: subscription.paypalSubscriptionId,
          planId,
        },
      });

      return Response.json({
        checkoutUrl: subscription.approveUrl,
        orderCode,
        paypalSubscriptionId: subscription.paypalSubscriptionId,
      });
    }

    const returnUrl = `${origin}/checkout/success?order_code=${encodeURIComponent(orderCode)}`;
    const paypalOrder = await createPayPalOrder({
      orderId: order.id,
      orderCode,
      currency,
      totalCents: subtotalCents,
      description: `${pkg.name} (${input.countryCode}) — ${input.businessName}`,
      items: [
        {
          name: `${pkg.name} (${input.countryCode})`,
          description: `${pkg.tagline} — ${input.businessName}`,
          unitAmountCents: price.amountCents,
          quantity: 1,
        },
        ...selectedAddons.map((addon) => ({
          name: addon.name,
          description: addon.description,
          unitAmountCents:
            currency === "CAD" ? addon.priceCadCents! : addon.priceUsdCents!,
          quantity: 1,
        })),
      ],
      customerEmail: input.email.toLowerCase(),
      returnUrl,
      cancelUrl,
    });

    await db
      .update(schema.orders)
      .set({ paypalOrderId: paypalOrder.paypalOrderId })
      .where(eq(schema.orders.id, order.id));

    await recordAuditLog({
      actorUserId: sessionData?.user?.id || null,
      entityType: "order",
      entityId: order.id,
      action: "paypal_order_created",
      metadata: { orderCode, paypalOrderId: paypalOrder.paypalOrderId },
    });

    return Response.json({
      checkoutUrl: paypalOrder.approveUrl,
      orderCode,
      paypalOrderId: paypalOrder.paypalOrderId,
    });
  } catch (error: any) {
    console.error("Checkout creation error:", error);
    return Response.json(
      {
        error:
          error?.message ||
          "Unable to initialize PayPal Checkout. Please verify PayPal configuration or try again.",
      },
      { status: 500 },
    );
  }
}

/**
 * Authoritative server-side verification & capture for /checkout/success:
 * Never trusts query params alone—verifies/captures directly via PayPal REST API
 * and fulfills idempotently alongside webhooks.
 */
export async function GET(request: NextRequest) {
  try {
    const token =
      request.nextUrl.searchParams.get("token") ||
      request.nextUrl.searchParams.get("order_id");
    const subscriptionId = request.nextUrl.searchParams.get("subscription_id");
    const orderCodeParam = request.nextUrl.searchParams.get("order_code");

    if (!token && !subscriptionId) {
      return Response.json(
        { error: "Missing PayPal token or subscription reference." },
        { status: 400 },
      );
    }

    const db = getDb();
    let order: (typeof schema.orders.$inferSelect) | undefined;
    let paypalStatus = "PENDING";

    if (subscriptionId) {
      const sub = await getPayPalSubscription(subscriptionId);
      paypalStatus = sub.status;

      if (sub.customOrderId) {
        [order] = await db
          .select()
          .from(schema.orders)
          .where(eq(schema.orders.id, sub.customOrderId))
          .limit(1);
      }
      if (!order) {
        [order] = await db
          .select()
          .from(schema.orders)
          .where(eq(schema.orders.paypalOrderId, subscriptionId))
          .limit(1);
      }
      if (!order && orderCodeParam) {
        [order] = await db
          .select()
          .from(schema.orders)
          .where(eq(schema.orders.orderCode, orderCodeParam))
          .limit(1);
      }
      if (!order) {
        return Response.json({ error: "Order not found" }, { status: 404 });
      }

      if (sub.status === "ACTIVE" && order.status !== "paid") {
        await fulfillPaidOrder({
          orderId: order.id,
          payerId: sub.payerId,
          transactionId: `${sub.id}-initial`,
          paypalOrderId: sub.id,
          subscriptionId: sub.id,
          paypalPlanId: sub.planId,
          nextBillingTime: sub.nextBillingTime,
          amountPaidCents: sub.lastPaymentAmountCents ?? order.totalCents,
          currency: sub.lastPaymentCurrency ?? order.currency,
        });
        [order] = await db
          .select()
          .from(schema.orders)
          .where(eq(schema.orders.id, order.id))
          .limit(1);
      }
    } else if (token) {
      let ppOrder = await getPayPalOrder(token);
      if (ppOrder.status === "APPROVED") {
        ppOrder = await capturePayPalOrder(token);
      }
      paypalStatus = ppOrder.status;

      if (ppOrder.customOrderId) {
        [order] = await db
          .select()
          .from(schema.orders)
          .where(eq(schema.orders.id, ppOrder.customOrderId))
          .limit(1);
      }
      if (!order) {
        [order] = await db
          .select()
          .from(schema.orders)
          .where(eq(schema.orders.paypalOrderId, ppOrder.id))
          .limit(1);
      }
      if (!order && orderCodeParam) {
        [order] = await db
          .select()
          .from(schema.orders)
          .where(eq(schema.orders.orderCode, orderCodeParam))
          .limit(1);
      }
      if (!order) {
        return Response.json({ error: "Order not found" }, { status: 404 });
      }

      if (ppOrder.status === "COMPLETED" && order.status !== "paid") {
        await fulfillPaidOrder({
          orderId: order.id,
          payerId: ppOrder.payerId,
          transactionId: ppOrder.captureId || ppOrder.id,
          paypalOrderId: ppOrder.id,
          amountPaidCents: ppOrder.amountCents ?? order.totalCents,
          currency: ppOrder.currency ?? order.currency,
        });
        [order] = await db
          .select()
          .from(schema.orders)
          .where(eq(schema.orders.id, order.id))
          .limit(1);
      }
    }

    if (!order) {
      return Response.json({ error: "Order not found" }, { status: 404 });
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
      paypalStatus,
      currency: order.currency,
      totalCents: order.totalCents,
      email: billing.email || "",
      businessName: billing.businessName || "",
      project: project || null,
    });
  } catch (error) {
    console.error("PayPal checkout verification error:", error);
    return Response.json(
      { error: "Unable to verify PayPal payment status right now." },
      { status: 500 },
    );
  }
}
