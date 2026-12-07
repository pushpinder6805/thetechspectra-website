import config from "@config/config.json";
import businessConfig from "@config/business.json";
import PostSingle from "@layouts/PostSingle";
import { getSinglePage } from "@lib/contentParser";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "@lib/seo";
import { plainify } from "@lib/utils/textConverter";
import { notFound } from "next/navigation";

const { blog_folder } = config.settings;
export const dynamicParams = false;

export async function generateMetadata({ params }) {
  const { single } = params;
  const posts = await getSinglePage(`content/${blog_folder}`);
  const post = posts.find((p) => p.slug === single);
  if (!post) {
    return buildPageMetadata({
      title: "Article Not Found | TheTechSpectra",
      description: "Article not found.",
      path: `/blogs/${single}`,
      noindex: true,
    });
  }
  const { frontmatter, content } = post;
  const desc =
    frontmatter.description ||
    frontmatter.desc ||
    (plainify(content) || "").slice(0, 155);

  return buildPageMetadata({
    title: `${frontmatter.meta_title || frontmatter.title} | TheTechSpectra`,
    description: desc,
    path: `/blogs/${single}`,
    image: frontmatter.image || null,
    type: "article",
  });
}

const Article = async ({ params }) => {
  const { single } = params;
  const posts = await getSinglePage(`content/${blog_folder}`);
  const post = posts.find((p) => p.slug == single);
  if (!post) notFound();
  const { frontmatter, content } = post;
  const description =
    frontmatter.description ||
    frontmatter.desc ||
    (plainify(content) || "").slice(0, 155);

  const articleLd = buildArticleJsonLd({
    title: frontmatter.title,
    description,
    url: `${businessConfig.siteUrl}/blogs/${single}`,
    datePublished: frontmatter.date,
    authorName: frontmatter.author || "TheTechSpectra",
    image: frontmatter.image || null,
  });

  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blog & Guides", path: "/blogs" },
    { name: frontmatter.title, path: `/blogs/${single}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <PostSingle frontmatter={frontmatter} content={content} />
    </>
  );
};

export const generateStaticParams = () => {
  const allSlug = getSinglePage(`content/${blog_folder}`);
  return allSlug.map((item) => ({
    single: item.slug,
  }));
};

export default Article;
