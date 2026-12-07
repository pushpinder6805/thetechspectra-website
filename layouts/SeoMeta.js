"use client";

import config from "@config/config.json";
import { plainify } from "@lib/utils/textConverter";
import { usePathname } from "next/navigation";

const SeoMeta = ({
  title,
  meta_title,
  image,
  description,
  canonical,
  noindex,
}) => {
  const { meta_image, meta_author, meta_description } = config.metadata;
  const base = config.site.base_url.replace(/\/+$/, "");
  const pathname = usePathname() || "/";
  const normalizedPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const resolvedImage = image || meta_image || "/images/og-cover.png";
  const imageUrl = resolvedImage.startsWith("http")
    ? resolvedImage
    : `${base}${resolvedImage.startsWith("/") ? "" : "/"}${resolvedImage}`;
  const canonicalUrl = canonical || `${base}${normalizedPath}`;

  return (
    <>
      {/* title */}
      <title>
        {plainify(meta_title ? meta_title : title ? title : config.site.title)}
      </title>

      {/* canonical url */}
      <link rel="canonical" href={canonicalUrl} itemProp="url" />

      {/* noindex robots */}
      {noindex && <meta name="robots" content="noindex,nofollow" />}

      {/* meta-description */}
      <meta
        name="description"
        content={plainify(description ? description : meta_description)}
      />

      {/* author from config.json */}
      <meta name="author" content={meta_author} />

      {/* og-title */}
      <meta
        property="og:title"
        content={plainify(
          meta_title ? meta_title : title ? title : config.site.title
        )}
      />

      {/* og-description */}
      <meta
        property="og:description"
        content={plainify(description ? description : meta_description)}
      />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={canonicalUrl} />

      {/* twitter-title */}
      <meta
        name="twitter:title"
        content={plainify(
          meta_title ? meta_title : title ? title : config.site.title
        )}
      />

      {/* twitter-description */}
      <meta
        name="twitter:description"
        content={plainify(description ? description : meta_description)}
      />

      {/* og-image */}
      <meta property="og:image" content={imageUrl} />

      {/* twitter-image */}
      <meta name="twitter:image" content={imageUrl} />
      <meta name="twitter:card" content="summary_large_image" />
    </>
  );
};

export default SeoMeta;
