import config from "@config/config.json";
import theme from "@config/theme.json";
import businessConfig from "@config/business.json";

import Footer from "@layouts/partials/Footer";
import Header from "@layouts/partials/Header";
import Providers from "@layouts/partials/Providers";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "../styles/style.scss";

export const metadata = {
  metadataBase: new URL(businessConfig.siteUrl),
  title: {
    default: "TheTechSpectra | Google Business Profile, Local SEO & Software Services",
    template: "%s",
  },
  description: config.metadata.meta_description,
  openGraph: {
    title: "TheTechSpectra | Google Business Profile, Local SEO & Software Services",
    description: config.metadata.meta_description,
    url: businessConfig.siteUrl,
    siteName: businessConfig.brandName,
    type: "website",
    images: [
      {
        url: `${businessConfig.siteUrl}/images/og-cover.png`,
        width: 1200,
        height: 630,
        alt: "TheTechSpectra — Google Business Profile & Local SEO Services",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TheTechSpectra | Google Business Profile, Local SEO & Software Services",
    description: config.metadata.meta_description,
    images: [`${businessConfig.siteUrl}/images/og-cover.png`],
  },
};

export default function RootLayout({ children }) {
  const pf = theme.fonts.font_family.primary;
  const sf = theme.fonts.font_family.secondary;
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: businessConfig.brandName,
    legalName: businessConfig.legalEntityName,
    url: businessConfig.siteUrl,
    logo: `${businessConfig.siteUrl}/images/logo.png`,
    image: `${businessConfig.siteUrl}/images/og-cover.png`,
    email: businessConfig.supportEmail,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Meerpur Kotla, Tehsil Nahan",
      addressRegion: "Sirmour, HP",
      addressCountry: "IN",
    },
    description: config.metadata.meta_description,
    areaServed: ["United States", "Canada"],
  };
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: businessConfig.brandName,
    url: businessConfig.siteUrl,
  };

  return (
    <html suppressHydrationWarning={true} lang="en">
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=5"
        />
        <link rel="shortcut icon" href={config.site.favicon} />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href={`https://fonts.googleapis.com/css2?family=${pf}${
            sf ? "&family=" + sf : ""
          }&display=swap`}
          rel="stylesheet"
        />
        <meta name="msapplication-TileColor" content="#076f62" />
        <meta name="theme-color" content="#fafbf8" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body suppressHydrationWarning={true}>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Header />
        <main id="main-content">
          <Providers>{children}</Providers>
        </main>
        <Footer />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
