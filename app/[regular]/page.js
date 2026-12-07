import NotFound from "@layouts/404";
import Contact from "@layouts/Contact";
import Default from "@layouts/Default";
import Faq from "@layouts/Faq";
import AIIntegration from "@layouts/AIIntegration";
import OpenSource from "@layouts/OpenSource";
import { getRegularPage, getSinglePage } from "@lib/contentParser";
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from "@lib/seo";
import { plainify } from "@lib/utils/textConverter";
import { notFound } from "next/navigation";

export const dynamicParams = false;

export async function generateMetadata({ params }) {
  const { regular } = params;
  const regularPageData = await getRegularPage(regular);
  const { title, meta_title, description, image, noindex, layout } =
    regularPageData.frontmatter;
  if (layout === "404") notFound();
  const fallbackDesc = (plainify(regularPageData.content) || "").slice(0, 155);

  return buildPageMetadata({
    title: meta_title || `${title} | TheTechSpectra`,
    description: description || fallbackDesc || "TheTechSpectra digital and local visibility services.",
    path: `/${regular}`,
    image: image || null,
    noindex: Boolean(noindex) || layout === "404",
  });
}

// for all regular pages
const RegularPages = async ({ params }) => {
  const { regular } = params;
  const regularPageData = await getRegularPage(regular);
  const { title, layout, faqs } = regularPageData.frontmatter;
  if (layout === "404") notFound();

  const breadcrumbLd =
    layout !== "404"
      ? buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: title || regular, path: `/${regular}` },
        ])
      : null;

  const faqLd =
    layout === "faq" && Array.isArray(faqs)
      ? buildFaqJsonLd(
          faqs.map((item) => ({
            question: plainify(item.title),
            answer: plainify(item.answer),
          })),
        )
      : null;

  return (
    <>
      {breadcrumbLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
      )}
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}
      {layout === "404" ? (
        <NotFound data={regularPageData} />
      ) : layout === "contact" ? (
        <Contact data={regularPageData} />
      ) : layout === "ai-integration" ? (
        <AIIntegration data={regularPageData} />
      ) : layout === "open-source" ? (
        <OpenSource data={regularPageData} />
      ) : layout === "faq" ? (
        <Faq data={regularPageData} />
      ) : (
        <Default data={regularPageData} />
      )}
    </>
  );
};
export default RegularPages;

// for regular page routes
export const generateStaticParams = async () => {
  const allslugs = await getSinglePage("content");
  const slugs = allslugs.map((item) => item.slug);
  return slugs.map((slug) => ({
    regular: slug,
  }));
};
