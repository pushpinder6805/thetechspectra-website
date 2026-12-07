const SANDBOX_BASE = "https://api-m.sandbox.paypal.com";
const LIVE_BASE = "https://api-m.paypal.com";

let _cachedToken: { value: string; expiresAt: number; mode: string } | null = null;
let _cachedProductId: string | null = null;
const _cachedPlanIds = new Map<string, string>();

export function getPayPalMode(): "live" | "sandbox" {
  return process.env.PAYPAL_MODE === "live" ? "live" : "sandbox";
}

export function getPayPalBaseUrl(): string {
  return getPayPalMode() === "live" ? LIVE_BASE : SANDBOX_BASE;
}

export function getPayPalAutopayPortalUrl(): string {
  return getPayPalMode() === "live"
    ? "https://www.paypal.com/myaccount/autopay/"
    : "https://www.sandbox.paypal.com/myaccount/autopay/";
}

export function isPayPalConfigured(): boolean {
  return Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
}

export function centsToPayPalValue(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function payPalValueToCents(val?: string | number | null): number | null {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.round(num * 100);
}

export async function getPayPalAccessToken(): Promise<string> {
  const mode = getPayPalMode();
  if (_cachedToken && _cachedToken.mode === mode && Date.now() < _cachedToken.expiresAt) {
    return _cachedToken.value;
  }

  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error(
      "PayPal credentials missing. Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in environment variables.",
    );
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.access_token) {
    throw new Error(
      data?.error_description ||
        data?.message ||
        `PayPal OAuth failed with HTTP ${res.status}`,
    );
  }

  const expiresInSec = Number(data.expires_in || 3200);
  _cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + Math.max(60, expiresInSec - 90) * 1000,
    mode,
  };
  return _cachedToken.value;
}

async function paypalRequest<T = any>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = await getPayPalAccessToken();
  const res = await fetch(`${getPayPalBaseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });

  if (res.status === 204) {
    return {} as T;
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : {};

  if (!res.ok) {
    const detailMsg =
      Array.isArray(data?.details) && data.details[0]?.description
        ? `${data.message || "PayPal error"}: ${data.details[0].description}`
        : data?.message || data?.error_description || `PayPal HTTP ${res.status}`;
    throw new Error(detailMsg);
  }

  return data as T;
}

export interface PayPalOrderSummary {
  id: string;
  status: string;
  customOrderId: string | null;
  captureId: string | null;
  payerId: string | null;
  payerEmail: string | null;
  amountCents: number | null;
  currency: string | null;
  approveUrl: string | null;
}

function parsePayPalOrder(data: any): PayPalOrderSummary {
  const pu = Array.isArray(data?.purchase_units) ? data.purchase_units[0] : null;
  const capture = Array.isArray(pu?.payments?.captures)
    ? pu.payments.captures[0]
    : null;
  const approveLink = Array.isArray(data?.links)
    ? data.links.find((l: any) => l.rel === "payer-action" || l.rel === "approve")
        ?.href || null
    : null;

  return {
    id: String(data?.id || ""),
    status: String(data?.status || ""),
    customOrderId: pu?.custom_id ? String(pu.custom_id) : null,
    captureId: capture?.id ? String(capture.id) : null,
    payerId: data?.payer?.payer_id ? String(data.payer.payer_id) : null,
    payerEmail: data?.payer?.email_address
      ? String(data.payer.email_address)
      : null,
    amountCents: payPalValueToCents(capture?.amount?.value || pu?.amount?.value),
    currency: capture?.amount?.currency_code || pu?.amount?.currency_code || null,
    approveUrl: approveLink,
  };
}

export async function createPayPalOrder(params: {
  orderId: string;
  orderCode: string;
  currency: "USD" | "CAD";
  totalCents: number;
  description: string;
  items: Array<{
    name: string;
    description?: string;
    unitAmountCents: number;
    quantity?: number;
  }>;
  customerEmail?: string;
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ paypalOrderId: string; approveUrl: string }> {
  const formattedTotal = centsToPayPalValue(params.totalCents);
  const data = await paypalRequest<any>("/v2/checkout/orders", {
    method: "POST",
    headers: {
      "PayPal-Request-Id": `ord-${params.orderCode}`,
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: params.orderCode,
          custom_id: params.orderId,
          invoice_id: params.orderCode,
          description: params.description.slice(0, 120),
          amount: {
            currency_code: params.currency,
            value: formattedTotal,
            breakdown: {
              item_total: {
                currency_code: params.currency,
                value: formattedTotal,
              },
            },
          },
          items: params.items.map((item) => ({
            name: item.name.slice(0, 120),
            description: (item.description || item.name).slice(0, 120),
            unit_amount: {
              currency_code: params.currency,
              value: centsToPayPalValue(item.unitAmountCents),
            },
            quantity: String(item.quantity || 1),
            category: "DIGITAL_GOODS",
          })),
        },
      ],
      payment_source: {
        paypal: {
          ...(params.customerEmail ? { email_address: params.customerEmail } : {}),
          experience_context: {
            brand_name: "THETECHSPECTRA",
            locale: "en-US",
            landing_page: "GUEST_CHECKOUT",
            shipping_preference: "NO_SHIPPING",
            user_action: "PAY_NOW",
            return_url: params.returnUrl,
            cancel_url: params.cancelUrl,
          },
        },
      },
    }),
  });

  const parsed = parsePayPalOrder(data);
  if (!parsed.id || !parsed.approveUrl) {
    throw new Error("PayPal did not return an approval link for this order.");
  }

  return { paypalOrderId: parsed.id, approveUrl: parsed.approveUrl };
}

export async function getPayPalOrder(paypalOrderId: string): Promise<PayPalOrderSummary> {
  const data = await paypalRequest<any>(
    `/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`,
  );
  return parsePayPalOrder(data);
}

export async function capturePayPalOrder(
  paypalOrderId: string,
): Promise<PayPalOrderSummary> {
  const existing = await getPayPalOrder(paypalOrderId);
  if (existing.status === "COMPLETED") {
    return existing;
  }

  const data = await paypalRequest<any>(
    `/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    {
      method: "POST",
      headers: {
        "PayPal-Request-Id": `cap-${paypalOrderId}`,
      },
      body: JSON.stringify({}),
    },
  );
  return parsePayPalOrder(data);
}

async function ensurePayPalProduct(): Promise<string> {
  if (process.env.PAYPAL_PRODUCT_ID) {
    return process.env.PAYPAL_PRODUCT_ID;
  }
  if (_cachedProductId) {
    return _cachedProductId;
  }

  const list = await paypalRequest<{ products?: Array<{ id: string; name: string }> }>(
    "/v1/catalogs/products?page_size=20",
  );
  const found = list.products?.find(
    (p) => p.name === "THETECHSPECTRA GBP & Local SEO Monthly Growth",
  );
  if (found?.id) {
    _cachedProductId = found.id;
    return found.id;
  }

  const created = await paypalRequest<{ id: string }>("/v1/catalogs/products", {
    method: "POST",
    headers: {
      "PayPal-Request-Id": "prod-thetechspectra-gbp-growth",
    },
    body: JSON.stringify({
      name: "THETECHSPECTRA GBP & Local SEO Monthly Growth",
      description:
        "Monthly Google Business Profile optimization, local SEO tracking, manual audits, and client portal reporting.",
      type: "SERVICE",
      category: "SOFTWARE",
      home_url: "https://www.thetechspectra.com/google-business-profile-management",
    }),
  });

  _cachedProductId = created.id;
  return created.id;
}

export async function ensurePayPalGrowthPlan(
  currency: "USD" | "CAD",
  amountCents: number,
): Promise<string> {
  const envOverride =
    currency === "CAD"
      ? process.env.PAYPAL_PLAN_ID_GROWTH_CAD
      : process.env.PAYPAL_PLAN_ID_GROWTH_USD;
  if (envOverride) return envOverride;

  const cacheKey = `${getPayPalMode()}:${currency}:${amountCents}`;
  const cached = _cachedPlanIds.get(cacheKey);
  if (cached) return cached;

  const productId = await ensurePayPalProduct();
  const targetName = `THETECHSPECTRA Business Growth (${currency} ${centsToPayPalValue(amountCents)}/mo)`;

  const existingPlans = await paypalRequest<{
    plans?: Array<{ id: string; name: string; status: string }>;
  }>(`/v1/billing/plans?product_id=${encodeURIComponent(productId)}&page_size=20`);

  const matched = existingPlans.plans?.find(
    (pl) => pl.status === "ACTIVE" && pl.name === targetName,
  );
  if (matched?.id) {
    _cachedPlanIds.set(cacheKey, matched.id);
    return matched.id;
  }

  const created = await paypalRequest<{ id: string }>("/v1/billing/plans", {
    method: "POST",
    headers: {
      "PayPal-Request-Id": `plan-growth-${currency}-${amountCents}`,
    },
    body: JSON.stringify({
      product_id: productId,
      name: targetName,
      description:
        "Ongoing monthly Google Business Profile & local SEO management with client portal snapshots and monthly reporting.",
      status: "ACTIVE",
      billing_cycles: [
        {
          frequency: {
            interval_unit: "MONTH",
            interval_count: 1,
          },
          tenure_type: "REGULAR",
          sequence: 1,
          total_cycles: 0,
          pricing_scheme: {
            fixed_price: {
              value: centsToPayPalValue(amountCents),
              currency_code: currency,
            },
          },
        },
      ],
      payment_preferences: {
        auto_bill_outstanding: true,
        setup_fee: {
          value: "0.00",
          currency_code: currency,
        },
        setup_fee_failure_action: "CANCEL",
        payment_failure_threshold: 3,
      },
    }),
  });

  _cachedPlanIds.set(cacheKey, created.id);
  return created.id;
}

export interface PayPalSubscriptionSummary {
  id: string;
  status: string;
  planId: string | null;
  customOrderId: string | null;
  payerId: string | null;
  payerEmail: string | null;
  lastPaymentAmountCents: number | null;
  lastPaymentCurrency: string | null;
  nextBillingTime: Date | null;
  approveUrl: string | null;
}

function parsePayPalSubscription(data: any): PayPalSubscriptionSummary {
  const approveLink = Array.isArray(data?.links)
    ? data.links.find((l: any) => l.rel === "approve" || l.rel === "payer-action")
        ?.href || null
    : null;
  const lastPay = data?.billing_info?.last_payment?.amount;
  const nextTimeRaw = data?.billing_info?.next_billing_time;

  return {
    id: String(data?.id || ""),
    status: String(data?.status || ""),
    planId: data?.plan_id ? String(data.plan_id) : null,
    customOrderId: data?.custom_id ? String(data.custom_id) : null,
    payerId: data?.subscriber?.payer_id
      ? String(data.subscriber.payer_id)
      : null,
    payerEmail: data?.subscriber?.email_address
      ? String(data.subscriber.email_address)
      : null,
    lastPaymentAmountCents: payPalValueToCents(lastPay?.value),
    lastPaymentCurrency: lastPay?.currency_code || null,
    nextBillingTime: nextTimeRaw ? new Date(nextTimeRaw) : null,
    approveUrl: approveLink,
  };
}

export async function createPayPalSubscription(params: {
  planId: string;
  orderId: string;
  orderCode: string;
  subscriberName: string;
  subscriberEmail: string;
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ paypalSubscriptionId: string; approveUrl: string }> {
  const nameParts = params.subscriberName.trim().split(/\s+/);
  const givenName = nameParts[0] || "Client";
  const surname = nameParts.slice(1).join(" ") || "Account";

  const data = await paypalRequest<any>("/v1/billing/subscriptions", {
    method: "POST",
    headers: {
      "PayPal-Request-Id": `sub-${params.orderCode}`,
    },
    body: JSON.stringify({
      plan_id: params.planId,
      custom_id: params.orderId,
      subscriber: {
        name: {
          given_name: givenName.slice(0, 120),
          surname: surname.slice(0, 120),
        },
        email_address: params.subscriberEmail,
      },
      application_context: {
        brand_name: "THETECHSPECTRA",
        locale: "en-US",
        shipping_preference: "NO_SHIPPING",
        user_action: "SUBSCRIBE_NOW",
        payment_method: {
          payer_selected: "PAYPAL",
          payee_preferred: "IMMEDIATE_PAYMENT_REQUIRED",
        },
        return_url: params.returnUrl,
        cancel_url: params.cancelUrl,
      },
    }),
  });

  const parsed = parsePayPalSubscription(data);
  if (!parsed.id || !parsed.approveUrl) {
    throw new Error("PayPal did not return a subscription approval link.");
  }

  return {
    paypalSubscriptionId: parsed.id,
    approveUrl: parsed.approveUrl,
  };
}

export async function getPayPalSubscription(
  subscriptionId: string,
): Promise<PayPalSubscriptionSummary> {
  const data = await paypalRequest<any>(
    `/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}`,
  );
  return parsePayPalSubscription(data);
}

export async function cancelPayPalSubscription(
  subscriptionId: string,
  reason = "Customer requested cancellation via client portal",
): Promise<void> {
  await paypalRequest(
    `/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
    {
      method: "POST",
      body: JSON.stringify({ reason: reason.slice(0, 127) }),
    },
  );
}

export async function verifyPayPalWebhookSignature(params: {
  headers: Headers;
  webhookEvent: Record<string, unknown>;
}): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  const transmissionId = params.headers.get("paypal-transmission-id");
  const transmissionSig = params.headers.get("paypal-transmission-sig");
  const transmissionTime = params.headers.get("paypal-transmission-time");
  const certUrl = params.headers.get("paypal-cert-url");
  const authAlgo = params.headers.get("paypal-auth-algo");

  if (
    !webhookId ||
    !transmissionId ||
    !transmissionSig ||
    !transmissionTime ||
    !certUrl ||
    !authAlgo
  ) {
    return false;
  }

  try {
    const verification = await paypalRequest<{ verification_status?: string }>(
      "/v1/notifications/verify-webhook-signature",
      {
        method: "POST",
        body: JSON.stringify({
          auth_algo: authAlgo,
          cert_url: certUrl,
          transmission_id: transmissionId,
          transmission_sig: transmissionSig,
          transmission_time: transmissionTime,
          webhook_id: webhookId,
          webhook_event: params.webhookEvent,
        }),
      },
    );
    return verification?.verification_status === "SUCCESS";
  } catch (err) {
    console.error("PayPal webhook signature verification request failed:", err);
    return false;
  }
}
