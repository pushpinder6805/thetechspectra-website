import type { Metadata } from "next";
import businessConfig from "@config/business.json";

const BASE_URL = businessConfig.siteUrl;

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  alternates?: Record<string, string>;
}): Metadata {
  const cleanPath = input.path === "/" ? "/" : `/${input.path.replace(/^\/+|\/+$/g, "")}`;
  const url = `${BASE_URL}${cleanPath}`;

  return {
    title: input.title,
    description: input.description,
    alternates: {
      canonical: url,
      ...(input.alternates ? { languages: input.alternates } : {}),
    },
    robots: input.noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      siteName: businessConfig.brandName,
      type: "website",
      images: [
        {
          url: `${BASE_URL}/images/og-cover.svg`,
          width: 1200,
          height: 630,
          alt: input.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [`${BASE_URL}/images/og-cover.svg`],
    },
  };
}

export function buildServiceJsonLd(input: {
  name: string;
  description: string;
  url: string;
  areaServed?: string[];
  offers?: Array<{ name: string; price: string; priceCurrency: string }>;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: input.name,
    description: input.description,
    url: input.url,
    provider: {
      "@type": "ProfessionalService",
      name: businessConfig.brandName,
      url: BASE_URL,
      email: businessConfig.supportEmail,
    },
    areaServed: input.areaServed || ["United States", "Canada"],
    ...(input.offers && input.offers.length > 0
      ? {
          offers: input.offers.map((offer) => ({
            "@type": "Offer",
            name: offer.name,
            price: offer.price,
            priceCurrency: offer.priceCurrency,
            availability: "https://schema.org/InStock",
          })),
        }
      : {}),
  };
}

export function buildFaqJsonLd(
  faqs: Array<{ question: string; answer: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${BASE_URL}${item.path === "/" ? "" : item.path}`,
    })),
  };
}
