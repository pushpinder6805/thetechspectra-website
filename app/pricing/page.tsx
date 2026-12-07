import PackageComparison from "@components/PackageComparison";
import EligibilityWizard from "@components/EligibilityWizard";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Google Business Profile & Local SEO Pricing (US & Canada) | TheTechSpectra",
  description:
    "Compare Business Launch (US$199 / CA$279), Business Optimize (US$399 / CA$549), Business Growth (US$299/mo / CA$399/mo), and add-on local SEO packages.",
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <>
      <section className="section inner-page">
        <div className="container">
          <div className="page-heading">
            <span className="eyebrow">CLEAR FIXED-SCOPE PACKAGES</span>
            <h1>Local visibility pricing for US &amp; Canada.</h1>
            <p>
              Choose a one-time setup or optimization package, start monthly
              management with no lock-in, or run our quick eligibility check first.
            </p>
          </div>
          <PackageComparison defaultRegion="US" showAddons={true} />
        </div>
      </section>

      <section className="section" style={{ background: "#fff" }}>
        <div className="container">
          <EligibilityWizard initialCountry="US" />
        </div>
      </section>
    </>
  );
}
