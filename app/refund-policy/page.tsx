import businessConfig from "@config/business.json";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Refund & Cancellation Policy | TheTechSpectra",
  description:
    "Transparent refund, proration, and cancellation terms for one-time Google Business Profile packages and Business Growth monthly plans.",
  path: "/refund-policy",
});

export default function RefundPolicyPage() {
  return (
    <section className="section inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">BILLING &amp; CANCELLATIONS</span>
          <h1>Refund &amp; Cancellation Policy</h1>
          <p>
            Effective December 2026 • {businessConfig.legalEntityName}
          </p>
        </div>

        <div className="p2-legal-prose">
          <h2>1. One-time packages (Business Launch &amp; Business Optimize)</h2>
          <ul>
            <li>
              <strong>Before specialist work begins:</strong>{" "}
              {businessConfig.refundPolicy.oneTimeBeforeWork}
            </li>
            <li>
              <strong>After specialist work has started:</strong>{" "}
              {businessConfig.refundPolicy.oneTimeInProgress}
            </li>
            <li>
              <strong>External outcomes:</strong> Fees compensate professional
              audit, setup, optimization, and documentation work—therefore
              completed work is not contingent on Google verification or ranking
              decisions.
            </li>
          </ul>

          <h2>2. Monthly management (Business Growth)</h2>
          <p>{businessConfig.refundPolicy.monthlySubscription}</p>

          <h2>3. How to request a cancellation or refund review</h2>
          <p>
            Use the Billing tab or Support Queue inside your client portal, or
            email{" "}
            <a href={`mailto:${businessConfig.supportEmail}`}>
              {businessConfig.supportEmail}
            </a>{" "}
            with your Order ID (`ORD-2026-...`) and Project ID.
          </p>
        </div>
      </div>
    </section>
  );
}
