import FreeAuditTool from "@components/FreeAuditTool";
import { buildBreadcrumbJsonLd, buildPageMetadata, buildServiceJsonLd } from "@lib/seo";
import businessConfig from "@config/business.json";

export const metadata = buildPageMetadata({
  title: "Free Google Business Profile & Local SEO Audit | TheTechSpectra",
  description:
    "Check your website local SEO readiness and request a free manual preliminary Google Business Profile audit for US or Canadian businesses.",
  path: "/free-google-business-profile-audit",
});

export default function FreeGoogleBusinessProfileAuditPage() {
  const ld = buildServiceJsonLd({
    name: "Free Google Business Profile & Local SEO Preliminary Audit",
    description:
      "Technical website local SEO assessment and specialist Google Business Profile preliminary eligibility review.",
    url: `${businessConfig.siteUrl}/free-google-business-profile-audit`,
  });
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Free Google Business Profile Audit", path: "/free-google-business-profile-audit" },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <section className="section inner-page">
        <div className="container">
          <div className="page-heading">
            <span className="eyebrow">FREE PRELIMINARY ASSESSMENT</span>
            <h1>Free Google Business Profile &amp; Local SEO Audit.</h1>
            <p>
              Run instant technical checks on your website and send your listing to
              our specialists for a manual preliminary review before choosing a package.
            </p>
          </div>
          <FreeAuditTool />
        </div>
      </section>
    </>
  );
}
