"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@components/Icon";
import { ADDONS, PACKAGES, formatCents } from "@lib/catalog";
import businessConfig from "@config/business.json";

export default function CheckoutView({
  initialPackage = "business-optimize",
  initialCountry = "US",
  initialAddon = "",
  cancelled = false,
}: {
  initialPackage?: string;
  initialCountry?: "US" | "CA";
  initialAddon?: string;
  cancelled?: boolean;
}) {
  const validPkg =
    PACKAGES.find(
      (p) => p.slug === initialPackage && p.billingType !== "custom",
    )?.slug || "business-optimize";

  const [packageSlug, setPackageSlug] = useState<
    "business-launch" | "business-optimize" | "business-growth"
  >(validPkg as "business-launch" | "business-optimize" | "business-growth");
  const [countryCode, setCountryCode] = useState<"US" | "CA">(
    initialCountry === "CA" ? "CA" : "US",
  );
  const [businessType, setBusinessType] = useState<
    "storefront" | "service_area" | "hybrid" | "online_only"
  >("storefront");
  const [selectedAddons, setSelectedAddons] = useState<string[]>(
    initialAddon ? [initialAddon] : [],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pkg = PACKAGES.find((p) => p.slug === packageSlug)!;
  const currency = countryCode === "CA" ? "CAD" : "USD";
  const baseCents = pkg.prices[countryCode].amountCents;

  const oneTimeAddons = ADDONS.filter(
    (a) =>
      a.billingType === "one_time" &&
      a.priceUsdCents !== null &&
      a.priceCadCents !== null,
  );
  const activeAddons =
    pkg.billingType === "one_time"
      ? oneTimeAddons.filter((a) => selectedAddons.includes(a.slug))
      : [];

  const addonsCents = activeAddons.reduce(
    (sum, a) => sum + (countryCode === "CA" ? a.priceCadCents! : a.priceUsdCents!),
    0,
  );
  const totalCents = baseCents + addonsCents;

  function toggleAddon(slug: string) {
    setSelectedAddons((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  }

  async function handleCheckout(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (businessType === "online_only") {
      setError(
        "Online-only businesses are generally ineligible for Google Business Profile. Book a consultation or choose Website Local SEO instead.",
      );
      return;
    }

    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageSlug,
          countryCode,
          businessType,
          currentNeed: fd.get("currentNeed") || "poor_visibility",
          contactName: fd.get("contactName"),
          email: fd.get("email"),
          phone: fd.get("phone"),
          businessName: fd.get("businessName"),
          addressLine1: fd.get("addressLine1"),
          city: fd.get("city"),
          stateProvince: fd.get("stateProvince"),
          postalCode: fd.get("postalCode"),
          websiteUrl: fd.get("websiteUrl"),
          mapsUrl: fd.get("mapsUrl"),
          addonSlugs: activeAddons.map((a) => a.slug),
          termsAccepted: fd.get("termsAccepted") === "on",
          authorizationAccepted: fd.get("authorizationAccepted") === "on",
          attribution: {
            sourcePage: "/checkout",
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error || "Unable to create checkout session.");
      }
      window.location.href = data.checkoutUrl;
    } catch (err: any) {
      setError(err.message || "Checkout failed.");
      setLoading(false);
    }
  }

  return (
    <div className="p2-checkout-grid">
      <form className="contact-form panel" onSubmit={handleCheckout}>
        {cancelled && (
          <div className="p2-warn-box" style={{ marginBottom: 20 }}>
            <Icon name="spark" size={18} />
            <div>
              Checkout was cancelled—nothing has been charged. You can adjust
              your package or submit again whenever ready.
            </div>
          </div>
        )}

        <h2>Order &amp; business details</h2>
        <p className="form-intro">
          Payment is processed securely through PayPal (PayPal balance or
          Debit/Credit Card). Once confirmed, your client portal project is
          generated automatically.
        </p>

        <div className="form-grid">
          <div>
            <label htmlFor="chk-pkg">Package</label>
            <select
              id="chk-pkg"
              value={packageSlug}
              onChange={(e) => setPackageSlug(e.target.value as typeof packageSlug)}
            >
              <option value="business-launch">Business Launch (One-time)</option>
              <option value="business-optimize">Business Optimize (One-time)</option>
              <option value="business-growth">Business Growth (Monthly)</option>
            </select>
          </div>
          <div>
            <label htmlFor="chk-country">Billing country &amp; currency</label>
            <select
              id="chk-country"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value as "US" | "CA")}
            >
              <option value="US">United States (USD)</option>
              <option value="CA">Canada (CAD)</option>
            </select>
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="chk-type">Business model eligibility</label>
            <select
              id="chk-type"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value as typeof businessType)}
            >
              <option value="storefront">Storefront / physical office</option>
              <option value="service_area">Service area business</option>
              <option value="hybrid">Hybrid (storefront + service area)</option>
              <option value="online_only">Online-only (no physical service)</option>
            </select>
          </div>
          <div>
            <label htmlFor="chk-need">Primary goal</label>
            <select id="chk-need" name="currentNeed" defaultValue="poor_visibility">
              <option value="not_listed">Create or claim profile</option>
              <option value="poor_visibility">Optimize &amp; rank baseline</option>
              <option value="monthly_management">Ongoing monthly management</option>
            </select>
          </div>
        </div>

        {businessType === "online_only" && (
          <div className="p2-warn-box" style={{ marginBottom: 18 }}>
            <Icon name="shield" size={18} />
            <div>
              <strong>Online-only businesses are generally ineligible for Google Business Profile.</strong>{" "}
              Instead of paying for Google Business Profile setup,{" "}
              <Link href="/book-consultation" style={{ textDecoration: "underline" }}>
                book a free consultation
              </Link>{" "}
              or explore <Link href="/local-seo-services" style={{ textDecoration: "underline" }}>Website Local SEO</Link>.
            </div>
          </div>
        )}

        <div className="form-grid">
          <div>
            <label htmlFor="chk-name">
              Contact full name <span>(required)</span>
            </label>
            <input
              id="chk-name"
              name="contactName"
              className="form-input"
              required
              placeholder="Alex Morgan"
            />
          </div>
          <div>
            <label htmlFor="chk-email">
              Portal &amp; receipt email <span>(required)</span>
            </label>
            <input
              id="chk-email"
              name="email"
              type="email"
              className="form-input"
              required
              placeholder="owner@business.com"
            />
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="chk-biz">
              Legal / real-world business name <span>(required)</span>
            </label>
            <input
              id="chk-biz"
              name="businessName"
              className="form-input"
              required
              placeholder="Austin Plumbing Services LLC"
            />
          </div>
          <div>
            <label htmlFor="chk-phone">Business phone</label>
            <input
              id="chk-phone"
              name="phone"
              className="form-input"
              placeholder="+1 (512) 555-0140"
            />
          </div>
        </div>

        <div>
          <label htmlFor="chk-addr">
            Billing &amp; business street address <span>(required)</span>
          </label>
          <input
            id="chk-addr"
            name="addressLine1"
            className="form-input"
            required
            placeholder="120 Congress Ave, Suite 400"
          />
        </div>

        <div className="form-grid" style={{ gridTemplateColumns: "1fr 1fr 0.8fr" }}>
          <div>
            <label htmlFor="chk-city">
              City <span>(required)</span>
            </label>
            <input
              id="chk-city"
              name="city"
              className="form-input"
              required
              placeholder={countryCode === "CA" ? "Toronto" : "Austin"}
            />
          </div>
          <div>
            <label htmlFor="chk-state">
              {countryCode === "CA" ? "Province" : "State"} <span>(required)</span>
            </label>
            <input
              id="chk-state"
              name="stateProvince"
              className="form-input"
              required
              placeholder={countryCode === "CA" ? "ON" : "TX"}
            />
          </div>
          <div>
            <label htmlFor="chk-zip">
              {countryCode === "CA" ? "Postal Code" : "ZIP"} <span>(required)</span>
            </label>
            <input
              id="chk-zip"
              name="postalCode"
              className="form-input"
              required
              placeholder={countryCode === "CA" ? "M5V 2T6" : "78701"}
            />
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="chk-web">Website URL</label>
            <input
              id="chk-web"
              name="websiteUrl"
              className="form-input"
              placeholder="https://yourbusiness.com"
            />
          </div>
          <div>
            <label htmlFor="chk-maps">Existing Google Maps URL</label>
            <input
              id="chk-maps"
              name="mapsUrl"
              className="form-input"
              placeholder="https://maps.google.com/..."
            />
          </div>
        </div>

        {pkg.billingType === "one_time" && (
          <div style={{ marginTop: 8 }}>
            <label>Optional fixed-price add-ons</label>
            <div style={{ display: "grid", gap: 8 }}>
              {oneTimeAddons.map((addon) => {
                const addonPrice =
                  countryCode === "CA"
                    ? addon.priceCadCents!
                    : addon.priceUsdCents!;
                return (
                  <label
                    key={addon.slug}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 12px",
                      border: "1px solid #dde3dd",
                      borderRadius: 9,
                      marginBottom: 0,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedAddons.includes(addon.slug)}
                      onChange={() => toggleAddon(addon.slug)}
                    />
                    <span style={{ flex: 1 }}>
                      {addon.name} —{" "}
                      <span style={{ fontWeight: 400 }}>{addon.description}</span>
                    </span>
                    <strong>{formatCents(addonPrice, currency)}</strong>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div
          style={{
            display: "grid",
            gap: 10,
            padding: 16,
            borderRadius: 12,
            background: "#f6f8f4",
            border: "1px solid #dde3dd",
          }}
        >
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              marginBottom: 0,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            <input type="checkbox" name="termsAccepted" required style={{ marginTop: 3 }} />
            <span>
              I accept the{" "}
              <Link href="/terms" target="_blank" style={{ textDecoration: "underline" }}>
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link href="/refund-policy" target="_blank" style={{ textDecoration: "underline" }}>
                Refund Policy
              </Link>{" "}
              and understand Google Business Profile is a free Google product;
              this fee covers professional agency services without guaranteed
              rankings or Google approval.
            </span>
          </label>

          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              marginBottom: 0,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              name="authorizationAccepted"
              required
              style={{ marginTop: 3 }}
            />
            <span>
              I grant written authorization for {businessConfig.brandName} to
              perform authorized profile audit, setup, and optimization work once
              delegated Manager access is provided (I retain primary ownership and
              will never share Google passwords or OTPs).
            </span>
          </label>
        </div>

        <button
          className="btn btn-primary"
          type="submit"
          disabled={loading || businessType === "online_only"}
          style={{ width: "100%" }}
        >
          {loading
            ? "Connecting to PayPal Checkout…"
            : `Continue to PayPal Checkout (${formatCents(totalCents, currency)}${pkg.billingType === "recurring" ? "/mo" : ""})`}
          {!loading && <Icon size={16} />}
        </button>

        {error && (
          <p className="contact-notice contact-notice-error" role="alert">
            {error}
          </p>
        )}
      </form>

      <aside className="portal-card">
        <span className="p2-badge p2-badge-accent">Order Summary</span>
        <h3 style={{ marginTop: 12, fontSize: 21 }}>{pkg.name}</h3>
        <div className="p2-price-amount">
          {formatCents(totalCents, currency)}
          {pkg.billingType === "recurring" ? "/mo" : ""}
        </div>
        <p style={{ fontSize: 12, color: "#59645c" }}>
          {pkg.billingType === "recurring" ? "Recurring monthly • cancel anytime" : "One-time payment"} •{" "}
          {pkg.targetTurnaround}
        </p>

        <div style={{ marginTop: 18 }}>
          <strong style={{ fontSize: 12, color: "#172b24" }}>Included scope</strong>
          <ul className="p2-checklist" style={{ marginTop: 10 }}>
            {pkg.deliverables.map((item) => (
              <li key={item}>
                <Icon name="check" size={15} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div style={{ marginTop: 18 }}>
          <strong style={{ fontSize: 12, color: "#172b24" }}>Explicit exclusions</strong>
          <ul style={{ marginTop: 8, paddingLeft: 18, fontSize: 12, lineHeight: 1.7 }}>
            {pkg.exclusions.map((ex) => (
              <li key={ex}>{ex}</li>
            ))}
          </ul>
        </div>

        <div className="p2-banner-note" style={{ marginTop: 16 }}>
          <Icon name="shield" size={17} />
          <div>
            <strong>
              {pkg.billingType === "recurring"
                ? "Monthly Subscription Policy:"
                : "One-Time Refund Guarantee:"}
            </strong>{" "}
            {pkg.billingType === "recurring"
              ? businessConfig.refundPolicy.monthlySubscription
              : businessConfig.refundPolicy.oneTimeBeforeWork}
          </div>
        </div>
      </aside>
    </div>
  );
}
