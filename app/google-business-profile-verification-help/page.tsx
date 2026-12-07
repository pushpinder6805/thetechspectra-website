import ServiceHubView from "@components/ServiceHubView";
import { SERVICE_PAGES } from "@lib/catalog";
import { buildBreadcrumbJsonLd, buildPageMetadata, buildServiceJsonLd } from "@lib/seo";
import businessConfig from "@config/business.json";

const pageData = SERVICE_PAGES["google-business-profile-verification-help"];

export const metadata = buildPageMetadata({
  title: pageData.seoTitle,
  description: pageData.metaDescription,
  path: `/${pageData.slug}`,
});

export default function GoogleBusinessProfileVerificationHelpPage() {
  const ld = buildServiceJsonLd({
    name: pageData.h1,
    description: pageData.metaDescription,
    url: `${businessConfig.siteUrl}/${pageData.slug}`,
  });
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Google Business Profile Services", path: "/google-business-profile-services" },
    { name: "Google Business Profile Verification Help", path: `/${pageData.slug}` },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <ServiceHubView serviceKey={pageData.slug} region="US" />
    </>
  );
}
