import config from "@config/config.json";
import Cta from "@layouts/components/Cta";
import SeoMeta from "@layouts/SeoMeta";
import { buildPageMetadata } from "@lib/seo";

import HomeBanner from "@layouts/partials/HomeBanner";
import HomeFeatures from "@layouts/partials/HomeFeatures";
import Services from "@layouts/partials/Services";
import Principles from "@layouts/partials/Principles";
import Workflow from "@layouts/partials/Workflow";
import { getListPage } from "../lib/contentParser";

export const metadata = buildPageMetadata({
  title: "TheTechSpectra | Websites, AI Integrations & Local SEO Services",
  description: config.metadata.meta_description,
  path: "/",
});

const Home = async () => {
  const homePage = await getListPage("content/_index.md");
  const { frontmatter } = homePage;
  const { banner, feature, services, principles, workflow, call_to_action } =
    frontmatter;
  const { title } = config.site;

  return (
    <>
      <SeoMeta title={title} />

      {/* Banner */}
      <HomeBanner banner={banner} />

      {/* Features */}
      <HomeFeatures feature={feature} />

      {/* services */}
      <Services services={services} />

      <Principles principles={principles} />

      {/* workflow */}
      <Workflow workflow={workflow} />

      {/* Cta */}
      <Cta cta={call_to_action} />
    </>
  );
};

export default Home;
