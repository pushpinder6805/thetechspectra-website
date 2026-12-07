import type { Metadata } from "next";
import businessConfig from "@config/business.json";

const BASE_URL = businessConfig.siteUrl;
const OG_IMAGE_URL = `${BASE_URL}/images/og-cover.png`;

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
  alternates?: Record<string, string>;
}): Metadata {
  const cleanPath = input.path === "/" ? "/" : `/${input.path.replace(/^\/+|\/+$/g, "")}`;
  const url = `${BASE_URL}${cleanPath === "/" ? "" : cleanPath}`;
  const resolvedImage = input.image
    ? input.image.startsWith("http")
      ? input.image
      : `${BASE_URL}${input.image.startsWith("/") ? "" : "/"}${input.image}`
    : OG_IMAGE_URL;

  return {
    title: input.title,
    description: input.description,
    alternates: {
      canonical: url,
      ...(input.alternates ? { languages: input.alternates } : {}),
    },
    robots: input.noindex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-snippet": -1,
            "max-image-preview": "large",
            "max-video-preview": -1,
          },
        },
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      siteName: businessConfig.brandName,
      type: input.type || "website",
      images: [
        {
          url: resolvedImage,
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
      images: [resolvedImage],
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
      legalName: businessConfig.legalEntityName,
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

export function buildArticleJsonLd(input: {
  title: string;
  description: string;
  url: string;
  datePublished?: string;
  authorName?: string;
  image?: string | null;
}) {
  const imageUrl = input.image
    ? input.image.startsWith("http")
      ? input.image
      : `${BASE_URL}${input.image.startsWith("/") ? "" : "/"}${input.image}`
    : OG_IMAGE_URL;

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.title,
    description: input.description,
    url: input.url,
    mainEntityOfPage: input.url,
    image: [imageUrl],
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    author: {
      "@type": "Organization",
      name: input.authorName || businessConfig.brandName,
      url: BASE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: businessConfig.brandName,
      url: BASE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${BASE_URL}/images/logo.png`,
      },
    },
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
