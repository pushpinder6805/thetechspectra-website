import ServiceHubView from "@components/ServiceHubView";
import { buildPageMetadata, buildServiceJsonLd } from "@lib/seo";
import businessConfig from "@config/business.json";

export const metadata = buildPageMetadata({
  title: "Canada Google Business Profile & Local SEO Services (CAD) | TheTechSpectra",
  description:
    "Fixed-price Google Business Profile setup (CA$279), optimization (CA$549), and monthly management (CA$399/mo) for local businesses across Canada.",
  path: "/ca",
  alternates: {
    "en-US": `${businessConfig.siteUrl}/us`,
    "en-CA": `${businessConfig.siteUrl}/ca`,
  },
});

export default function CaRegionPage() {
  const ld = buildServiceJsonLd({
    name: "Canada Google Business Profile & Local SEO Services",
    description:
      "Fixed-price CA$ Google Business Profile setup, optimization, and monthly management across Canada.",
    url: `${businessConfig.siteUrl}/ca`,
    areaServed: ["Canada"],
    offers: [
      { name: "Business Launch", price: "279", priceCurrency: "CAD" },
      { name: "Business Optimize", price: "549", priceCurrency: "CAD" },
      { name: "Business Growth", price: "399", priceCurrency: "CAD" },
    ],
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ServiceHubView serviceKey="google-business-profile-services" region="CA" />
    </>
  );
}
