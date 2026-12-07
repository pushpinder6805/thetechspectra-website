import Link from "next/link";
import Icon from "@components/Icon";
import { INDUSTRIES } from "@lib/catalog";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Industries We Serve — Local SEO & Google Business Profile | TheTechSpectra",
  description:
    "Google Business Profile setup, Maps optimization, and local SEO for plumbers, HVAC, electricians, roofers, cleaners, landscapers, healthcare, restaurants, auto repair, and legal/real estate.",
  path: "/industries",
});

export default function IndustriesIndexPage() {
  return (
    <section className="section inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">LOCAL INDUSTRIES</span>
          <h1>Local visibility built for high-intent trades &amp; clinics.</h1>
          <p>
            Start with call- and visit-driven service businesses across the US
            and Canada—configured cleanly around Google representation guidelines.
          </p>
        </div>

        <div className="service-grid">
          {INDUSTRIES.map((ind, i) => (
            <Link
              key={ind.slug}
              href={`/industries/${ind.slug}`}
              className="service-card"
            >
              <div className="card-top">
                <span className="icon-tile">
                  <Icon name="globe" />
                </span>
                <span className="card-number">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3>{ind.name}</h3>
              <p>{ind.summary}</p>
              <span className="service-card-link">
                Explore {ind.name} scope <Icon size={16} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
