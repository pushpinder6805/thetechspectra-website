import Link from "next/link";
import Icon from "@components/Icon";
import PackageComparison from "@components/PackageComparison";
import EligibilityWizard from "@components/EligibilityWizard";
import { INDUSTRIES, PHASE_BLUEPRINTS, SERVICE_PAGES } from "@lib/catalog";
import businessConfig from "@config/business.json";

export default function ServiceHubView({
  serviceKey = "google-business-profile-services",
  region = "US",
}: {
  serviceKey?: string;
  region?: "US" | "CA";
}) {
  const page =
    SERVICE_PAGES[serviceKey] || SERVICE_PAGES["google-business-profile-services"];

  const primaryActionHref = page.requiresConsultationFirst
    ? `/book-consultation?country=${region}&need=${serviceKey.includes("reinstatement") ? "suspended" : "verification_issue"}`
    : `/checkout?package=${page.recommendedPackage}&country=${region}`;

  const primaryActionLabel = page.requiresConsultationFirst
    ? "Book Consultation First"
    : "Start With This Package";

  return (
    <>
      <section className="section inner-page">
        <div className="container">
          <div className="p2-hero-grid">
            <div className="p2-hero-copy">
              <span className="eyebrow">
                <Icon name="globe" size={14} /> {page.eyebrow}
              </span>
              <h1>{page.h1}</h1>
              <p>{page.lead}</p>
              <div className="p2-hero-actions">
                <Link className="btn btn-primary" href={primaryActionHref}>
                  {primaryActionLabel} <Icon size={16} />
                </Link>
                <Link
                  className="btn btn-secondary"
                  href="/free-business-profile-audit"
                >
                  Run Free Preliminary Audit
                </Link>
              </div>
              <ul className="p2-trust-list">
                {page.highlights.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={16} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <aside className="p2-summary-card">
              <span className="p2-badge p2-badge-accent">
                Transparent Delivery &amp; Portal
              </span>
              <h3>What happens after you sign up</h3>
              <ul className="p2-checklist">
                {page.checklist.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={16} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="p2-banner-note">
                <Icon name="shield" size={18} />
                <div>
                  <strong>Independent Agency Notice:</strong>{" "}
                  {businessConfig.disclosures.independentAgency}
                </div>
              </div>
            </aside>
          </div>

          <div className="p2-route-pills" aria-label="Local visibility service pages">
            {Object.values(SERVICE_PAGES).map((s) => (
              <Link
                key={s.slug}
                href={`/${s.slug}`}
                className={`p2-route-pill ${s.slug === page.slug ? "is-active" : ""}`}
              >
                {s.h1
                  .replace("Google Business Profile ", "GBP ")
                  .replace(" & Readiness", "")
                  .replace(" & Suspension Help", "")}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "#fff" }}>
        <div className="container">
          <EligibilityWizard initialCountry={region} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <PackageComparison defaultRegion={region} showAddons={true} />
        </div>
      </section>

      <section className="section" style={{ background: "#fff" }}>
        <div className="container">
          <span className="eyebrow">STRUCTURED 6-PHASE WORKFLOW</span>
          <h2 style={{ marginTop: 8 }}>
            Every phase, snapshot, and deliverable visible in your portal
          </h2>
          <p style={{ marginTop: 10, maxWidth: 680, fontSize: 14 }}>
            Track weighted phase completion, inspect specialist-uploaded PDF reports,
            Excel spreadsheets, and profile snapshots, approve copy, add your own
            requests, and open support tickets at any step.
          </p>

          <div className="p2-phase-grid" style={{ marginTop: 28 }}>
            {PHASE_BLUEPRINTS.map((phase) => (
              <article className="p2-phase-card" key={phase.phaseNumber}>
                <span className="p2-badge p2-badge-accent">
                  Phase {phase.phaseNumber} • {phase.targetWindow}
                </span>
                <h3>{phase.name}</h3>
                <p>{phase.agencyWork}</p>
                <p
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: "1px solid #edf0ea",
                    color: "#172b24",
                    fontSize: 12,
                  }}
                >
                  <strong>Exit condition:</strong> {phase.exitCondition}
                </p>
              </article>
            ))}
          </div>

          <div className="p2-warn-box" style={{ marginTop: 22 }}>
            <Icon name="shield" size={18} />
            <div>
              <strong>Compliance &amp; Verification Policy:</strong>{" "}
              {businessConfig.disclosures.noGuarantees}{" "}
              {businessConfig.disclosures.ownershipAndAccess}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 20,
              flexWrap: "wrap",
            }}
          >
            <div>
              <span className="eyebrow">PRIORITY LOCAL INDUSTRIES</span>
              <h2 style={{ marginTop: 8 }}>Built for call-driven local businesses</h2>
            </div>
            <Link className="btn btn-secondary" href="/industries">
              View All Industries <Icon size={16} />
            </Link>
          </div>

          <div className="service-grid" style={{ marginTop: 26 }}>
            {INDUSTRIES.slice(0, 6).map((ind, idx) => (
              <Link
                href={`/industries/${ind.slug}`}
                className="service-card"
                key={ind.slug}
              >
                <div className="card-top">
                  <span className="icon-tile">
                    <Icon name="globe" />
                  </span>
                  <span className="card-number">0{idx + 1}</span>
                </div>
                <h3>{ind.name}</h3>
                <p>{ind.summary}</p>
                <span className="service-card-link">
                  Industry SEO scope <Icon size={16} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
