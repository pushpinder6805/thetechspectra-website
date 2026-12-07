"use client";

import { useState } from "react";
import Icon from "@components/Icon";

export default function ConsultationBookingForm({
  defaultCountry = "US",
  defaultNeed = "poor_visibility",
  defaultLocations = 1,
  calcom15MinUrl = "https://cal.com/thetechspectra/15min",
  calcom30MinUrl = "https://cal.com/thetechspectra/30min",
}: {
  defaultCountry?: string;
  defaultNeed?: string;
  defaultLocations?: number;
  calcom15MinUrl?: string;
  calcom30MinUrl?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<any>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);

    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactName: fd.get("contactName"),
          email: fd.get("email"),
          phone: fd.get("phone"),
          businessName: fd.get("businessName"),
          countryCode: fd.get("countryCode"),
          businessType: fd.get("businessType"),
          currentNeed: fd.get("currentNeed"),
          locationsCount: Number(fd.get("locationsCount") || 1),
          websiteUrl: fd.get("websiteUrl"),
          mapsUrl: fd.get("mapsUrl"),
          timezone: fd.get("timezone"),
          preferredWindow: fd.get("preferredWindow"),
          notes: fd.get("notes"),
          source:
            fd.get("countryCode") === "OTHER" || Number(fd.get("locationsCount")) >= 4
              ? "custom_quote"
              : "consultation",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to submit consultation.");
      setConfirmation(data);
    } catch (err: any) {
      setError(err.message || "Unable to submit consultation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="contact-grid" style={{ gap: 36 }}>
      <form className="contact-form panel" onSubmit={handleSubmit}>
        <h2>Book a specialist consultation</h2>
        <p className="form-intro">
          Ideal for multi-location quotes, verification troubleshooting, suspended
          profiles, or custom scope reviews outside the US &amp; Canada.
        </p>

        <div className="form-grid">
          <div>
            <label htmlFor="cons-name">
              Your name <span>(required)</span>
            </label>
            <input
              id="cons-name"
              name="contactName"
              className="form-input"
              required
              placeholder="Alex Morgan"
            />
          </div>
          <div>
            <label htmlFor="cons-email">
              Email address <span>(required)</span>
            </label>
            <input
              id="cons-email"
              name="email"
              type="email"
              className="form-input"
              required
              placeholder="alex@business.com"
            />
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="cons-biz">
              Business name <span>(required)</span>
            </label>
            <input
              id="cons-biz"
              name="businessName"
              className="form-input"
              required
              placeholder="Northside HVAC LLC"
            />
          </div>
          <div>
            <label htmlFor="cons-phone">Phone number</label>
            <input
              id="cons-phone"
              name="phone"
              className="form-input"
              placeholder="+1 (512) 555-0140"
            />
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="cons-country">Country / region</label>
            <select
              id="cons-country"
              name="countryCode"
              defaultValue={
                defaultCountry === "CA" || defaultCountry === "OTHER"
                  ? defaultCountry
                  : "US"
              }
            >
              <option value="US">United States (USD)</option>
              <option value="CA">Canada (CAD)</option>
              <option value="OTHER">Other region (Custom quote)</option>
            </select>
          </div>
          <div>
            <label htmlFor="cons-type">Business model</label>
            <select id="cons-type" name="businessType" defaultValue="storefront">
              <option value="storefront">Storefront</option>
              <option value="service_area">Service area</option>
              <option value="hybrid">Hybrid</option>
              <option value="online_only">Online-only (Website SEO)</option>
            </select>
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="cons-need">Primary need</label>
            <select
              id="cons-need"
              name="currentNeed"
              defaultValue={defaultNeed}
            >
              <option value="not_listed">Not listed yet / setup</option>
              <option value="poor_visibility">Poor local visibility / optimization</option>
              <option value="verification_issue">Verification / access issue</option>
              <option value="suspended">Suspended profile appeal</option>
              <option value="monthly_management">Ongoing monthly management</option>
            </select>
          </div>
          <div>
            <label htmlFor="cons-loc">Locations</label>
            <input
              id="cons-loc"
              name="locationsCount"
              type="number"
              min={1}
              max={500}
              defaultValue={defaultLocations}
              className="form-input"
            />
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="cons-tz">Your timezone</label>
            <select
              id="cons-tz"
              name="timezone"
              defaultValue="America/New_York"
            >
              <option value="America/New_York">Eastern (America/New_York)</option>
              <option value="America/Chicago">Central (America/Chicago)</option>
              <option value="America/Denver">Mountain (America/Denver)</option>
              <option value="America/Los_Angeles">Pacific (America/Los_Angeles)</option>
              <option value="America/Toronto">Toronto (America/Toronto)</option>
              <option value="America/Vancouver">Vancouver (America/Vancouver)</option>
              <option value="Asia/Kolkata">India (Asia/Kolkata)</option>
              <option value="UTC">UTC / Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="cons-slot">Preferred day / time window</label>
            <input
              id="cons-slot"
              name="preferredWindow"
              className="form-input"
              placeholder="e.g. Tue/Thu 10:00 AM – 1:00 PM"
            />
          </div>
        </div>

        <div className="form-grid">
          <div>
            <label htmlFor="cons-web">Website URL</label>
            <input
              id="cons-web"
              name="websiteUrl"
              className="form-input"
              placeholder="https://example.com"
            />
          </div>
          <div>
            <label htmlFor="cons-maps">Existing Google Maps URL</label>
            <input
              id="cons-maps"
              name="mapsUrl"
              className="form-input"
              placeholder="https://maps.google.com/..."
            />
          </div>
        </div>

        <div>
          <label htmlFor="cons-notes">Context or current issue details</label>
          <textarea
            id="cons-notes"
            name="notes"
            className="form-textarea"
            rows={4}
            placeholder="Share suspension notices, verification attempts, or multi-location details."
          />
        </div>

        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? "Submitting consultation…" : "Confirm Consultation Request"}
          {!loading && <Icon size={16} />}
        </button>

        {error && (
          <p className="contact-notice contact-notice-error" role="alert">
            {error}
          </p>
        )}

        {confirmation && (
          <div className="p2-banner-note" style={{ marginTop: 18 }}>
            <Icon name="check" size={18} />
            <div>
              <strong>Consultation logged ({confirmation.leadCode}).</strong>{" "}
              {confirmation.message}
              <div style={{ marginTop: 6 }}>
                Preliminary path: <strong>{confirmation.recommendation?.headline}</strong>
              </div>
            </div>
          </div>
        )}
      </form>

      <aside className="portal-card">
        <span className="eyebrow">MEETING &amp; CAL.COM SCHEDULING</span>
        <h3 style={{ marginTop: 10 }}>What we review on the call</h3>
        <ul className="p2-checklist">
          <li>
            <Icon name="check" size={16} />
            <span>Business eligibility &amp; duplicate listing check</span>
          </li>
          <li>
            <Icon name="check" size={16} />
            <span>Exact fixed-scope or multi-location quote before you pay</span>
          </li>
          <li>
            <Icon name="check" size={16} />
            <span>Delegated Manager access steps (you retain full ownership)</span>
          </li>
        </ul>

        <div style={{ marginTop: 20, display: "grid", gap: 10 }}>
          {calcom15MinUrl && (
            <a
              href={calcom15MinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ width: "100%", justifyContent: "space-between" }}
            >
              <span>15-Min Discovery / Audit Call</span>
              <Icon size={16} />
            </a>
          )}
          {calcom30MinUrl && (
            <a
              href={calcom30MinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{ width: "100%", justifyContent: "space-between" }}
            >
              <span>30-Min Strategy Consultation</span>
              <Icon size={16} />
            </a>
          )}
        </div>

        <div className="p2-banner-note" style={{ marginTop: 16 }}>
          <Icon name="calendar" size={18} />
          <div>
            Submit the form to log your case details in our CRM, then pick a
            15-minute discovery or 30-minute deep-dive Cal.com slot above.
          </div>
        </div>
      </aside>
    </div>
  );
}
