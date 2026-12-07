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
            Effective December 2026 • {businessConfig.legalEntityName} •{" "}
            {businessConfig.billingAddress}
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
              <strong>Once specialist work is in progress:</strong>{" "}
              {businessConfig.refundPolicy.oneTimeInProgress}
            </li>
            <li>
              <strong>External platform decisions:</strong> Service fees compensate
              professional audit, setup guidance, optimization execution, and manual
              deliverables—completed work is not contingent on Google LLC verification
              or ranking outcomes.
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
            with your Order ID (<code>ORD-2026-...</code>) and Project ID.
          </p>
          <p>
            <strong>Billing Entity:</strong> {businessConfig.legalEntityName},{" "}
            {businessConfig.billingAddress}.
          </p>
        </div>
      </div>
    </section>
  );
}
