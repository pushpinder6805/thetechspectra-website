"use client";

import { useState } from "react";
import Icon from "@components/Icon";
import StatusBadge from "@components/StatusBadge";

const STEP_LABELS = [
  "1. Account & Identity",
  "2. Location & Model",
  "3. Contact & Operations",
  "4. Google Profile & SEO",
  "5. Brand Assets",
  "6. Access & Authorization",
];

export default function OnboardingWizard({
  project,
  onSaved,
}: {
  project: any;
  onSaved: () => void;
}) {
  const initialData = project.onboarding?.data || {};
  const [step, setStep] = useState<number>(project.onboarding?.currentStep || 1);
  const [formData, setFormData] = useState<Record<string, any>>(initialData);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function updateField(key: string, value: any) {
    setFormData((prev) => ({ ...prev, [key]: value }));
  }

  async function saveDraftOrSubmit(submit: boolean) {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch(`/api/portal/projects/${project.id}/onboarding`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentStep: step,
          submit,
          data: formData,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to save onboarding.");
      setNotice(
        submit
          ? `Submitted onboarding v${json.onboarding.version} for specialist review.`
          : "Draft saved — you can resume anytime.",
      );
      onSaved();
    } catch (err: any) {
      setError(err.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAssetUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("projectId", project.id);
      fd.append("category", "onboarding_asset");
      fd.append("title", `Onboarding Asset: ${file.name}`);
      fd.append("file", file);
      const res = await fetch("/api/files/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      setNotice(`Uploaded ${file.name} securely.`);
      onSaved();
    } catch (err: any) {
      setError(err.message || "File upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  const onboardingAssets = (project.attachments || []).filter(
    (a: any) => a.category === "onboarding_asset",
  );

  return (
    <div className="portal-card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <span className="eyebrow">PHASE 1 STRUCTURED ONBOARDING</span>
          <h2 style={{ fontSize: 22, marginTop: 6 }}>
            Business intake &amp; delegated access
          </h2>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <StatusBadge status={project.onboarding?.status || "draft"} />
          <span className="p2-badge">v{project.onboarding?.version || 1}</span>
        </div>
      </div>

      {project.onboarding?.missingDetailsNote && (
        <div className="p2-warn-box" style={{ marginTop: 16 }}>
          <Icon name="spark" size={18} />
          <div>
            <strong>Specialist requested missing details:</strong>{" "}
            {project.onboarding.missingDetailsNote}
          </div>
        </div>
      )}

      <div className="p2-banner-note" style={{ marginTop: 16 }}>
        <Icon name="shield" size={18} />
        <div>
          <strong>Access Security Policy:</strong> Never share Google passwords,
          OTPs, recovery codes, or verification PINs. You retain primary ownership
          and invite our agency solely as a delegated Manager.
        </div>
      </div>

      <div className="portal-tabs" style={{ marginTop: 18 }}>
        {STEP_LABELS.map((label, idx) => {
          const sNum = idx + 1;
          return (
            <button
              key={label}
              type="button"
              className={`portal-tab ${step === sNum ? "is-active" : ""}`}
              onClick={() => setStep(sNum)}
            >
              {label}
            </button>
          );
        })}
      </div>

      {step === 1 && (
        <div style={{ display: "grid", gap: 14 }}>
          <div className="form-grid">
            <div>
              <label>Primary contact name</label>
              <input
                className="form-input"
                value={formData.accountName || ""}
                onChange={(e) => updateField("accountName", e.target.value)}
              />
            </div>
            <div>
              <label>Contact email</label>
              <input
                className="form-input"
                value={formData.accountEmail || ""}
                onChange={(e) => updateField("accountEmail", e.target.value)}
              />
            </div>
          </div>
          <div className="form-grid">
            <div>
              <label>Phone &amp; timezone</label>
              <input
                className="form-input"
                placeholder="+1 (512) 555-0140 • America/Chicago"
                value={formData.accountPhone || ""}
                onChange={(e) => updateField("accountPhone", e.target.value)}
              />
            </div>
            <div>
              <label>Additional authorized contacts</label>
              <input
                className="form-input"
                placeholder="Co-owner or office manager email"
                value={formData.authorizedContacts || ""}
                onChange={(e) => updateField("authorizedContacts", e.target.value)}
              />
            </div>
          </div>
          <div className="form-grid">
            <div>
              <label>Real-world legal / DBA business name</label>
              <input
                className="form-input"
                value={formData.businessLegalName || ""}
                onChange={(e) => updateField("businessLegalName", e.target.value)}
              />
            </div>
            <div>
              <label>Primary industry / trade</label>
              <input
                className="form-input"
                placeholder="Plumbing, HVAC, Dental Clinic..."
                value={formData.industry || ""}
                onChange={(e) => updateField("industry", e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div style={{ display: "grid", gap: 14 }}>
          <div className="form-grid">
            <div>
              <label>Country</label>
              <select
                value={formData.countryCode || "US"}
                onChange={(e) => updateField("countryCode", e.target.value)}
              >
                <option value="US">United States</option>
                <option value="CA">Canada</option>
              </select>
            </div>
            <div>
              <label>Business model &amp; address visibility</label>
              <select
                value={formData.businessModel || "storefront"}
                onChange={(e) => updateField("businessModel", e.target.value)}
              >
                <option value="storefront">Storefront (show address)</option>
                <option value="service_area">Service area (hide street address)</option>
                <option value="hybrid">Hybrid (storefront + service areas)</option>
              </select>
            </div>
          </div>
          <div>
            <label>Street address (for verification/storefront)</label>
            <input
              className="form-input"
              value={formData.addressLine1 || ""}
              onChange={(e) => updateField("addressLine1", e.target.value)}
            />
          </div>
          <div className="form-grid" style={{ gridTemplateColumns: "1fr 1fr 0.8fr" }}>
            <div>
              <label>City</label>
              <input
                className="form-input"
                value={formData.city || ""}
                onChange={(e) => updateField("city", e.target.value)}
              />
            </div>
            <div>
              <label>State / Province</label>
              <input
                className="form-input"
                value={formData.stateProvince || ""}
                onChange={(e) => updateField("stateProvince", e.target.value)}
              />
            </div>
            <div>
              <label>ZIP / Postal Code</label>
              <input
                className="form-input"
                value={formData.postalCode || ""}
                onChange={(e) => updateField("postalCode", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label>Service areas (cities / counties / postal prefixes)</label>
            <input
              className="form-input"
              placeholder="Austin, Round Rock, Cedar Park..."
              value={formData.serviceAreas || ""}
              onChange={(e) => updateField("serviceAreas", e.target.value)}
            />
          </div>
        </div>
      )}

      {step === 3 && (
        <div style={{ display: "grid", gap: 14 }}>
          <div className="form-grid">
            <div>
              <label>Public business phone</label>
              <input
                className="form-input"
                value={formData.publicPhone || formData.accountPhone || ""}
                onChange={(e) => updateField("publicPhone", e.target.value)}
              />
            </div>
            <div>
              <label>Website URL</label>
              <input
                className="form-input"
                value={formData.websiteUrl || ""}
                onChange={(e) => updateField("websiteUrl", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label>Appointment / booking URL (optional)</label>
            <input
              className="form-input"
              placeholder="https://yourbusiness.com/book"
              value={formData.bookingUrl || ""}
              onChange={(e) => updateField("bookingUrl", e.target.value)}
            />
          </div>
          <div>
            <label>Opening &amp; holiday hours</label>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="Mon–Fri 8:00 AM–6:00 PM; Sat 9:00 AM–2:00 PM; Closed Sunday"
              value={formData.hours || ""}
              onChange={(e) => updateField("hours", e.target.value)}
            />
          </div>
          <div>
            <label>Core services &amp; products to list</label>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="Water heater installation, emergency leak repair, drain cleaning..."
              value={formData.servicesList || ""}
              onChange={(e) => updateField("servicesList", e.target.value)}
            />
          </div>
        </div>
      )}

      {step === 4 && (
        <div style={{ display: "grid", gap: 14 }}>
          <div className="form-grid">
            <div>
              <label>Existing Google Maps URL (if any)</label>
              <input
                className="form-input"
                value={formData.mapsUrl || ""}
                onChange={(e) => updateField("mapsUrl", e.target.value)}
              />
            </div>
            <div>
              <label>Current verification / ownership status</label>
              <select
                value={formData.existingStatus || "verified_owner"}
                onChange={(e) => updateField("existingStatus", e.target.value)}
              >
                <option value="not_listed">Not listed yet</option>
                <option value="unverified">Created, unverified</option>
                <option value="verified_owner">Verified — I am owner</option>
                <option value="need_claim">Listed — owned by someone else / unclaimed</option>
                <option value="suspended">Currently suspended</option>
              </select>
            </div>
          </div>
          <div>
            <label>Target cities, priority services &amp; ideal customers</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={formData.targetCustomers || ""}
              onChange={(e) => updateField("targetCustomers", e.target.value)}
            />
          </div>
          <div>
            <label>Goals, local competitors &amp; priority keywords</label>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="Top 3 local competitors and target search terms..."
              value={formData.marketingGoals || ""}
              onChange={(e) => updateField("marketingGoals", e.target.value)}
            />
          </div>
        </div>
      )}

      {step === 5 && (
        <div style={{ display: "grid", gap: 16 }}>
          <p style={{ fontSize: 13.5 }}>
            Upload your logo, storefront signage, team photos, service vehicle
            photos, or business registration documents (only where necessary for
            verification). Files go straight into private encrypted storage.
          </p>
          <div>
            <label htmlFor="onb-file-upload">Upload asset (PNG, JPG, PDF, XLSX, CSV)</label>
            <input
              id="onb-file-upload"
              type="file"
              onChange={handleAssetUpload}
              disabled={uploading}
              style={{ fontSize: 13 }}
            />
          </div>

          {onboardingAssets.length > 0 && (
            <div style={{ display: "grid", gap: 8 }}>
              <strong style={{ fontSize: 12 }}>Uploaded onboarding assets</strong>
              {onboardingAssets.map((file: any) => (
                <div
                  key={file.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    borderRadius: 9,
                    border: "1px solid #dde3dd",
                    fontSize: 13,
                  }}
                >
                  <span>{file.fileName}</span>
                  <a
                    href={`/api/files/${file.id}?download=1`}
                    className="text-link"
                  >
                    Download
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {step === 6 && (
        <div style={{ display: "grid", gap: 14 }}>
          <div>
            <label>Google Business Profile Manager invitation status</label>
            <select
              value={formData.gbpAccessStatus || "pending_invite"}
              onChange={(e) => updateField("gbpAccessStatus", e.target.value)}
            >
              <option value="pending_invite">Need instructions to invite agency Manager</option>
              <option value="invited">Sent Google Business Profile Manager invitation to agency</option>
              <option value="new_profile">No profile yet — create under my Google account guidance</option>
            </select>
          </div>
          <div>
            <label>Optional CMS / Search Console / Analytics access notes</label>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="Note if you invited our email to Search Console, Analytics, or website CMS (never enter passwords)."
              value={formData.optionalAccessNotes || ""}
              onChange={(e) => updateField("optionalAccessNotes", e.target.value)}
            />
          </div>
          <label
            style={{
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={Boolean(formData.writtenChangeConsent)}
              onChange={(e) => updateField("writtenChangeConsent", e.target.checked)}
              style={{ marginTop: 3 }}
            />
            <span>
              I confirm all submitted business details are accurate and authorize
              TheTechSpectra to implement the contracted scope once approved.
            </span>
          </label>
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginTop: 24,
          paddingTop: 18,
          borderTop: "1px solid #edf0ea",
        }}
      >
        <div style={{ display: "flex", gap: 10 }}>
          {step > 1 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setStep(step - 1)}
            >
              Previous
            </button>
          )}
          {step < 6 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setStep(step + 1)}
            >
              Next Step
            </button>
          )}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={saving}
            onClick={() => saveDraftOrSubmit(false)}
          >
            Save Draft
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={() => saveDraftOrSubmit(true)}
          >
            {saving ? "Submitting…" : "Submit Onboarding"}
            <Icon size={16} />
          </button>
        </div>
      </div>

      {notice && (
        <p className="contact-notice contact-notice-success" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="contact-notice contact-notice-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
