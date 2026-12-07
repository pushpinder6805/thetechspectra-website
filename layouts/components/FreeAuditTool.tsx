"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@components/Icon";

export default function FreeAuditTool() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const payload = {
      contactName: String(fd.get("contactName") || "Business Owner"),
      email: String(fd.get("email") || ""),
      businessName: String(fd.get("businessName") || ""),
      cityServiceArea: String(fd.get("cityServiceArea") || ""),
      countryCode: String(fd.get("countryCode") || "US"),
      businessType: String(fd.get("businessType") || "storefront"),
      websiteUrl: String(fd.get("websiteUrl") || ""),
      mapsUrl: String(fd.get("mapsUrl") || ""),
      attribution: {
        landingPath: "/free-google-business-profile-audit",
        referrer: typeof document !== "undefined" ? document.referrer : "",
      },
    };

    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to run preliminary audit.");
      }
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Unable to complete audit.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="contact-grid" style={{ gap: 36 }}>
      <form className="contact-form panel" onSubmit={handleSubmit}>
        <span className="p2-badge p2-badge-accent">Free Preliminary Audit</span>
        <h2 style={{ marginTop: 12 }}>Check your local visibility readiness</h2>
        <p className="form-intro">
          We run live on-site local SEO checks on your website and log a manual
          specialist review request for your Google Business Profile.
        </p>

        <div className="form-grid">
          <div>
            <label htmlFor="audit-biz">
              Business name <span>(required)</span>
            </label>
            <input
              id="audit-biz"
              name="businessName"
              className="form-input"
              placeholder="Austin Plumbing Services"
              required
            />
          </div>
          <div>
            <label htmlFor="audit-city">
              City / primary service area <span>(required)</span>
            </label>
            <input
              id="audit-city"
              name="cityServiceArea"
              className="form-input"
              placeholder="Austin, TX or Toronto, ON"
              required
            />
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="audit-country">Country</label>
            <select id="audit-country" name="countryCode" defaultValue="US">
              <option value="US">United States (USD)</option>
              <option value="CA">Canada (CAD)</option>
              <option value="OTHER">Other region</option>
            </select>
          </div>
          <div>
            <label htmlFor="audit-type">Business type</label>
            <select id="audit-type" name="businessType" defaultValue="storefront">
              <option value="storefront">Storefront</option>
              <option value="service_area">Service area</option>
              <option value="hybrid">Hybrid</option>
              <option value="online_only">Online-only</option>
            </select>
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="audit-name">Your name</label>
            <input
              id="audit-name"
              name="contactName"
              className="form-input"
              placeholder="Jordan Taylor"
            />
          </div>
          <div>
            <label htmlFor="audit-email">
              Email for audit report <span>(required)</span>
            </label>
            <input
              id="audit-email"
              name="email"
              type="email"
              className="form-input"
              placeholder="owner@company.com"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="audit-web">Website URL</label>
          <input
            id="audit-web"
            name="websiteUrl"
            className="form-input"
            placeholder="https://yourbusiness.com"
          />
        </div>

        <div>
          <label htmlFor="audit-maps">
            Google Maps / Profile URL <span>(optional)</span>
          </label>
          <input
            id="audit-maps"
            name="mapsUrl"
            className="form-input"
            placeholder="https://maps.google.com/..."
          />
        </div>

        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? "Checking website & saving audit…" : "Run Preliminary Audit"}
          {!loading && <Icon size={16} />}
        </button>

        {error && (
          <p className="contact-notice contact-notice-error" role="alert">
            {error}
          </p>
        )}
      </form>

      <aside className="portal-card">
        {!result ? (
          <>
            <span className="eyebrow">HOW THIS AUDIT WORKS</span>
            <h3 style={{ marginTop: 10 }}>Honest signals, no inflated scores</h3>
            <p style={{ marginTop: 10, fontSize: 13.5, lineHeight: 1.75 }}>
              When you submit your details, we inspect your public website HTML
              for HTTPS, title/meta coverage, H1 structure, mobile viewport,
              phone visibility, and LocalBusiness schema.
            </p>
            <ul className="p2-checklist">
              <li>
                <Icon name="check" size={16} />
                <span>
                  Google Business Profile fields that require manual listing review are clearly marked{" "}
                  <strong>Unavailable</strong> rather than shown as zero.
                </span>
              </li>
              <li>
                <Icon name="check" size={16} />
                <span>
                  Creates an agency CRM record ({`LEAD-xxxxx`}) so our team can
                  review your listing manually before you buy.
                </span>
              </li>
              <li>
                <Icon name="check" size={16} />
                <span>
                  No Google account login or passwords required.
                </span>
              </li>
            </ul>
          </>
        ) : (
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <span className="p2-badge p2-badge-success">
                Audit Logged • {result.leadCode}
              </span>
              {result.preliminaryScore !== null && (
                <strong style={{ fontSize: 22, color: "#172b24" }}>
                  {result.preliminaryScore}/100
                </strong>
              )}
            </div>

            <h3 style={{ marginTop: 14, fontSize: 19 }}>
              {result.recommendation?.headline}
            </h3>
            <p style={{ marginTop: 6, fontSize: 13, lineHeight: 1.7 }}>
              {result.recommendation?.explanation}
            </p>

            <div style={{ marginTop: 18, display: "grid", gap: 10 }}>
              {result.dimensions?.map((dim: any) => (
                <div
                  key={dim.dimension}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: "1px solid #dde3dd",
                    background: "#fafbf8",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#172b24",
                    }}
                  >
                    <span>{dim.dimension}</span>
                    <span>
                      {dim.score !== null ? `${dim.score}%` : "Unavailable (manual review)"}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, marginTop: 4, lineHeight: 1.55 }}>
                    {dim.note}
                  </p>
                </div>
              ))}
            </div>

            {result.websiteChecks?.length > 0 && (
              <div style={{ marginTop: 18 }}>
                <strong style={{ fontSize: 12, color: "#172b24" }}>
                  Live Website Checks
                </strong>
                <ul className="p2-checklist" style={{ marginTop: 10 }}>
                  {result.websiteChecks.map((chk: any) => (
                    <li key={chk.label}>
                      <Icon
                        name={chk.status === "pass" ? "check" : "spark"}
                        size={15}
                      />
                      <span>
                        <strong>{chk.label}:</strong> {chk.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p style={{ fontSize: 11.5, color: "#59645c", marginTop: 12 }}>
              {result.disclaimer}
            </p>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
              <Link
                className="btn btn-primary"
                href={
                  result.recommendation?.route === "direct_checkout"
                    ? `/checkout?package=${result.recommendation.recommendedPackageSlug}`
                    : "/book-consultation"
                }
              >
                {result.recommendation?.route === "direct_checkout"
                  ? "Proceed to Package"
                  : "Schedule Consultation"}
                <Icon size={16} />
              </Link>
              <a
                className="btn btn-secondary"
                href="https://cal.com/thetechspectra/15min"
                target="_blank"
                rel="noopener noreferrer"
              >
                15-Min Cal.com Review
              </a>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
