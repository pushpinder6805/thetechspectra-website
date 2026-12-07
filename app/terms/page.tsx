import businessConfig from "@config/business.json";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Terms & Conditions | TheTechSpectra",
  description:
    "Service terms, independent provider disclosure, client authorization, deliverables scope, and cancellation terms for TheTechSpectra services.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <section className="section inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">SERVICE AGREEMENT</span>
          <h1>Terms &amp; Conditions</h1>
          <p>
            Effective December 2026 • {businessConfig.legalEntityName} •{" "}
            {businessConfig.billingAddress}
          </p>
        </div>

        <div className="p2-legal-prose">
          <h2>1. Independent agency disclosure</h2>
          <p>{businessConfig.disclosures.independentAgency}</p>

          <h2>2. No guarantee of Google approval or rankings</h2>
          <p>{businessConfig.disclosures.noGuarantees}</p>

          <h2>3. Business eligibility &amp; accurate representation</h2>
          <p>
            Clients confirm their business is eligible under Google Business
            Profile guidelines (real-world storefront, service-area, or hybrid
            presence). We do not create duplicate listings, fake addresses,
            unstaffed virtual office listings, keyword-stuffed names, or
            incentivized/gated review schemes.
          </p>

          <h2>4. Ownership, authorization &amp; access</h2>
          <p>
            {businessConfig.disclosures.ownershipAndAccess} Before profile edits
            begin, the client confirms written authorization at checkout and
            provides delegated Manager access.
          </p>

          <h2>5. Deliverables, approvals &amp; internal targets</h2>
          <p>
            Each order snapshots its exact purchased inclusions, exclusions, and
            price. Target phase durations begin once mandatory onboarding data and
            delegated access are provided. External delays (awaiting customer
            approvals or Google review) are tracked separately from agency work.
          </p>

          <h2>6. Metrics &amp; reporting disclaimer</h2>
          <p>{businessConfig.disclosures.metricsDisclaimer}</p>

          <h2>7. Billing entity &amp; contact</h2>
          <p>
            Services are provided by {businessConfig.legalEntityName},{" "}
            {businessConfig.billingAddress}. Support &amp; notices:{" "}
            <a href={`mailto:${businessConfig.supportEmail}`}>
              {businessConfig.supportEmail}
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
