import ServiceHubView from "@components/ServiceHubView";
import { SERVICE_PAGES } from "@lib/catalog";
import { buildPageMetadata, buildServiceJsonLd } from "@lib/seo";
import businessConfig from "@config/business.json";

const pageData = SERVICE_PAGES["google-business-profile-optimization"];

export const metadata = buildPageMetadata({
  title: pageData.seoTitle,
  description: pageData.metaDescription,
  path: `/${pageData.slug}`,
});

export default function GbpOptimizationPage() {
  const ld = buildServiceJsonLd({
    name: pageData.h1,
    description: pageData.metaDescription,
    url: `${businessConfig.siteUrl}/${pageData.slug}`,
    offers: [{ name: "Business Optimize", price: "399", priceCurrency: "USD" }],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ServiceHubView serviceKey={pageData.slug} region="US" />
    </>
  );
}
