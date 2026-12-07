import type { MetadataRoute } from "next";
import businessConfig from "@config/business.json";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard",
          "/dashboard/",
          "/admin",
          "/admin/",
          "/checkout",
          "/checkout/",
          "/login",
          "/signup",
          "/elements",
          "/404",
        ],
      },
    ],
    sitemap: `${businessConfig.siteUrl}/sitemap.xml`,
    host: businessConfig.siteUrl,
  };
}
