import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "@components/Icon";
import PackageComparison from "@components/PackageComparison";
import { INDUSTRIES } from "@lib/catalog";
import { buildPageMetadata, buildServiceJsonLd } from "@lib/seo";
import businessConfig from "@config/business.json";

export const dynamicParams = false;

export function generateStaticParams() {
  return INDUSTRIES.map((ind) => ({ slug: ind.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const ind = INDUSTRIES.find((item) => item.slug === params.slug);
  if (!ind) {
    return buildPageMetadata({
      title: "Industry Not Found | TheTechSpectra",
      description: "Local SEO industry page",
      path: "/industries",
      noindex: true,
    });
  }
  return buildPageMetadata({
    title: `${ind.headline} | TheTechSpectra`,
    description: ind.summary,
    path: `/industries/${ind.slug}`,
  });
}

export default function IndustryDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const ind = INDUSTRIES.find((item) => item.slug === params.slug);
  if (!ind) notFound();

  const ld = buildServiceJsonLd({
    name: ind.headline,
    description: ind.summary,
    url: `${businessConfig.siteUrl}/industries/${ind.slug}`,
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="section inner-page">
        <div className="container">
          <div className="p2-hero-grid">
            <div className="p2-hero-copy">
              <span className="eyebrow">INDUSTRY LOCAL SEO • {ind.name.toUpperCase()}</span>
              <h1>{ind.headline}</h1>
              <p>{ind.summary}</p>
              <div className="p2-hero-actions">
                <Link
                  className="btn btn-primary"
                  href={`/checkout?package=${ind.typicalPackage}&country=US`}
                >
                  Start Recommended Package <Icon size={16} />
                </Link>
                <Link
                  className="btn btn-secondary"
                  href="/free-google-business-profile-audit"
                >
                  Free Preliminary Audit
                </Link>
              </div>
            </div>

            <aside className="p2-summary-card">
              <span className="p2-badge p2-badge-accent">Core Priorities</span>
              <h3>What we focus on for {ind.name}</h3>
              <ul className="p2-checklist">
                {ind.keyFocus.map((focus) => (
                  <li key={focus}>
                    <Icon name="check" size={16} />
                    <span>{focus}</span>
                  </li>
                ))}
              </ul>
              <Link className="text-link" href="/industries">
                Browse all industries <Icon size={15} />
              </Link>
            </aside>
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "#fff" }}>
        <div className="container">
          <PackageComparison defaultRegion="US" showAddons={false} />
        </div>
      </section>
    </>
  );
}
