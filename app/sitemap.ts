import type { MetadataRoute } from "next";
import { getSinglePage } from "@lib/contentParser";
import { INDUSTRIES, SERVICE_PAGES } from "@lib/catalog";
import businessConfig from "@config/business.json";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = businessConfig.siteUrl;
  const now = new Date();

  const staticRoutes = [
    "",
    "/pricing",
    "/us",
    "/ca",
    "/industries",
    "/free-business-profile-audit",
    "/book-consultation",
    "/ai-integration",
    "/open-source",
    "/blogs",
    "/faq",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/refund-policy",
  ];

  const serviceRoutes = Object.keys(SERVICE_PAGES).map((slug) => `/${slug}`);
  const industryRoutes = INDUSTRIES.map((ind) => `/industries/${ind.slug}`);

  let blogRoutes: string[] = [];
  try {
    const posts = getSinglePage("content/blogs");
    blogRoutes = posts.map((post: { slug: string }) => `/blogs/${post.slug}`);
  } catch {
    blogRoutes = [];
  }

  return [...staticRoutes, ...serviceRoutes, ...industryRoutes, ...blogRoutes].map(
    (route) => ({
      url: `${baseUrl}${route}`,
      lastModified: now,
      changeFrequency: route === "" || route.includes("google") ? "weekly" : "monthly",
      priority:
        route === ""
          ? 1
          : route === "/google-business-profile-services" || route === "/pricing"
            ? 0.95
            : route.startsWith("/google-") || route === "/local-seo-services"
              ? 0.9
              : 0.7,
    }),
  );
}
