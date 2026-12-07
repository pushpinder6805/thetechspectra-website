import ServiceHubView from "@components/ServiceHubView";
import { buildPageMetadata, buildServiceJsonLd } from "@lib/seo";
import businessConfig from "@config/business.json";

export const metadata = buildPageMetadata({
  title: "US Google Business Profile & Local SEO Services (USD) | TheTechSpectra",
  description:
    "Fixed-price Google Business Profile setup (US$199), optimization (US$399), and monthly management (US$299/mo) for local businesses across the United States.",
  path: "/us",
  alternates: {
    "en-US": `${businessConfig.siteUrl}/us`,
    "en-CA": `${businessConfig.siteUrl}/ca`,
  },
});

export default function UsRegionPage() {
  const ld = buildServiceJsonLd({
    name: "United States Google Business Profile & Local SEO Services",
    description:
      "Fixed-price US$ Google Business Profile setup, optimization, and monthly management across the United States.",
    url: `${businessConfig.siteUrl}/us`,
    areaServed: ["United States"],
    offers: [
      { name: "Business Launch", price: "199", priceCurrency: "USD" },
      { name: "Business Optimize", price: "399", priceCurrency: "USD" },
      { name: "Business Growth", price: "299", priceCurrency: "USD" },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ServiceHubView serviceKey="google-business-profile-services" region="US" />
    </>
  );
}
