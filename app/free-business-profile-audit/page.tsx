import FreeAuditTool from "@components/FreeAuditTool";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Free Google Business Profile Preliminary Audit | TheTechSpectra",
  description:
    "Check your website local SEO readiness and request a free manual preliminary Google Business Profile audit for US or Canadian local businesses.",
  path: "/free-business-profile-audit",
});

export default function FreeBusinessProfileAuditPage() {
  return (
    <section className="section inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">FREE PRELIMINARY ASSESSMENT</span>
          <h1>Free Business Profile &amp; Local SEO Audit.</h1>
          <p>
            Run instant technical checks on your website and send your listing to
            our specialists for a manual preliminary review before choosing a package.
          </p>
        </div>
        <FreeAuditTool />
      </div>
    </section>
  );
}
