import { redirect } from "next/navigation";
import CustomerPortal from "@components/CustomerPortal";
import { getServerSession } from "@lib/auth";
import { buildPageMetadata } from "@lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Client Portal | TheTechSpectra",
  description: "Track project phases, upload assets, view reports, and manage support tickets.",
  path: "/dashboard",
  noindex: true,
});

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: { tab?: string; project?: string };
}) {
  const sessionData = await getServerSession();
  if (!sessionData) {
    redirect("/login?next=/dashboard");
  }

  return (
    <section className="portal-shell">
      <CustomerPortal
        initialTab={searchParams?.tab || "overview"}
        initialProjectId={searchParams?.project || ""}
      />
    </section>
  );
}
