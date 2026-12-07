import ServiceHubView from "@components/ServiceHubView";
import { SERVICE_PAGES } from "@lib/catalog";
import { buildPageMetadata, buildServiceJsonLd, buildBreadcrumbJsonLd } from "@lib/seo";
import businessConfig from "@config/business.json";

const pageData = SERVICE_PAGES["google-business-profile-services"];

export const metadata = buildPageMetadata({
  title: pageData.seoTitle,
  description: pageData.metaDescription,
  path: `/${pageData.slug}`,
});

export default function GoogleBusinessProfileServicesPage() {
  const serviceLd = buildServiceJsonLd({
    name: pageData.h1,
    description: pageData.metaDescription,
    url: `${businessConfig.siteUrl}/${pageData.slug}`,
    offers: [
      { name: "Business Launch", price: "199", priceCurrency: "USD" },
      { name: "Business Optimize", price: "399", priceCurrency: "USD" },
      { name: "Business Growth", price: "299", priceCurrency: "USD" },
    ],
  });
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Google Business Profile Services", path: `/${pageData.slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <ServiceHubView serviceKey={pageData.slug} region="US" />
    </>
  );
}
