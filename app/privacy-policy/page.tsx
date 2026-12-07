import businessConfig from "@config/business.json";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Privacy Policy | TheTechSpectra",
  description:
    "How TheTechSpectra collects, protects, stores, and retains customer information, portal uploads, and delegated access permissions.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <section className="section inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">LEGAL &amp; DATA PROTECTION</span>
          <h1>Privacy Policy</h1>
          <p>
            Effective December 2026 • {businessConfig.legalEntityName}
          </p>
        </div>

        <div className="p2-legal-prose">
          <h2>1. Who we are</h2>
          <p>
            {businessConfig.legalEntityName} operates {businessConfig.siteUrl} and
            provides custom software engineering, AI integration, and local
            visibility / Google Business Profile consultancy services. Contact:{" "}
            <a href={`mailto:${businessConfig.supportEmail}`}>
              {businessConfig.supportEmail}
            </a>
            . Billing &amp; registered details: {businessConfig.billingAddress}.
          </p>

          <h2>2. Information we collect</h2>
          <ul>
            <li>
              <strong>Contact &amp; lead records:</strong> Name, email, phone,
              business name, city/country, website URL, and optional Google Maps
              URL submitted via free audits, consultations, or contact forms.
            </li>
            <li>
              <strong>Checkout &amp; billing records:</strong> Billing address,
              purchased package snapshot, invoice metadata, and Stripe customer/order
              identifiers. Payment cards are processed directly by Stripe Hosted
              Checkout—we never collect or store raw card numbers.
            </li>
            <li>
              <strong>Portal onboarding &amp; project files:</strong> Structured
              business details, brand assets, storefront photos, and uploaded
              verification or reporting files stored in encrypted private storage.
            </li>
          </ul>

          <h2>3. Strict Google credential policy</h2>
          <p>
            {businessConfig.disclosures.ownershipAndAccess} Our forms and APIs
            explicitly reject password, OTP, or recovery code submissions.
          </p>

          <h2>4. Security, retention &amp; deletion</h2>
          <p>
            Portal access is isolated by organization membership and verified
            server-side sessions. Private documents are streamed only to
            authenticated organization members and assigned agency staff. Upon
            project completion or subscription cancellation, clients may request
            export or deletion of uploaded onboarding documents subject to
            statutory invoicing retention obligations.
          </p>
        </div>
      </div>
    </section>
  );
}
