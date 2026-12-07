"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@components/Icon";
import { recommendPackage, type CountryCode } from "@lib/catalog";

export default function EligibilityWizard({
  initialCountry = "US",
}: {
  initialCountry?: CountryCode;
}) {
  const [country, setCountry] = useState<CountryCode>(initialCountry);
  const [businessType, setBusinessType] = useState<
    "storefront" | "service_area" | "hybrid" | "online_only"
  >("storefront");
  const [currentNeed, setCurrentNeed] = useState<
    | "not_listed"
    | "poor_visibility"
    | "verification_issue"
    | "suspended"
    | "monthly_management"
  >("poor_visibility");
  const [locationsCount, setLocationsCount] = useState<number>(1);

  const result = recommendPackage({
    country,
    businessType,
    currentNeed,
    locationsCount,
  });

  const checkoutHref =
    result.route === "direct_checkout"
      ? `/checkout?package=${result.recommendedPackageSlug}&country=${country === "CA" ? "CA" : "US"}`
      : result.route === "ineligible_website_seo"
        ? `/local-seo-services`
        : `/book-consultation?need=${currentNeed}&country=${country}&locations=${locationsCount}`;

  const ctaLabel =
    result.route === "direct_checkout"
      ? "Proceed to Checkout"
      : result.route === "ineligible_website_seo"
        ? "Explore Website Local SEO"
        : "Book Free Consultation";

  return (
    <div className="p2-wizard" id="eligibility-wizard">
      <span className="eyebrow">
        <Icon name="spark" size={14} /> PACKAGE &amp; ELIGIBILITY WIZARD
      </span>
      <h2 style={{ marginTop: 10, fontSize: "clamp(24px, 3vw, 32px)" }}>
        Find the right starting path in 30 seconds.
      </h2>
      <p style={{ fontSize: 14, marginTop: 8 }}>
        Check eligibility and get matched to direct checkout or a specialist
        consultation before paying.
      </p>

      <div className="p2-wizard-grid">
        <div>
          <label htmlFor="wiz-country">Country / region</label>
          <select
            id="wiz-country"
            value={country}
            onChange={(e) => setCountry(e.target.value as CountryCode)}
          >
            <option value="US">United States (USD)</option>
            <option value="CA">Canada (CAD)</option>
            <option value="OTHER">Other region (Custom quote)</option>
          </select>
        </div>

        <div>
          <label htmlFor="wiz-type">Business model</label>
          <select
            id="wiz-type"
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value as typeof businessType)}
          >
            <option value="storefront">Storefront / physical office</option>
            <option value="service_area">Service area (travel to clients)</option>
            <option value="hybrid">Hybrid (storefront + service area)</option>
            <option value="online_only">Online-only (no physical contact)</option>
          </select>
        </div>

        <div>
          <label htmlFor="wiz-need">Current situation</label>
          <select
            id="wiz-need"
            value={currentNeed}
            onChange={(e) => setCurrentNeed(e.target.value as typeof currentNeed)}
          >
            <option value="not_listed">Not listed yet / need claiming</option>
            <option value="poor_visibility">Verified, poor local visibility</option>
            <option value="verification_issue">Access or verification issue</option>
            <option value="suspended">Profile is suspended</option>
            <option value="monthly_management">Need monthly management</option>
          </select>
        </div>

        <div>
          <label htmlFor="wiz-locations">Number of locations</label>
          <select
            id="wiz-locations"
            value={locationsCount}
            onChange={(e) => setLocationsCount(Number(e.target.value))}
          >
            <option value={1}>1 location</option>
            <option value={2}>2 locations</option>
            <option value={3}>3 locations</option>
            <option value={4}>4+ locations (Enterprise)</option>
          </select>
        </div>
      </div>

      <div className="p2-wizard-result">
        <div style={{ maxWidth: 680 }}>
          <span
            className={`p2-badge ${
              result.route === "direct_checkout"
                ? "p2-badge-success"
                : result.route === "ineligible_website_seo"
                  ? "p2-badge-warn"
                  : "p2-badge-accent"
            }`}
          >
            {result.route === "direct_checkout"
              ? "Eligible for direct checkout"
              : result.route === "ineligible_website_seo"
                ? "Google Business Profile ineligible — Website SEO path"
                : "Specialist consultation first"}
          </span>
          <h3 style={{ marginTop: 10, fontSize: 20 }}>{result.headline}</h3>
          <p style={{ marginTop: 6, fontSize: 13.5, lineHeight: 1.7 }}>
            {result.explanation}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn btn-primary" href={checkoutHref}>
            {ctaLabel} <Icon size={16} />
          </Link>
          <Link className="btn btn-secondary" href="/free-google-business-profile-audit">
            Free Preliminary Audit
          </Link>
        </div>
      </div>
    </div>
  );
}
