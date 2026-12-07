import Link from "next/link";
import { redirect } from "next/navigation";
import AdminPortal from "@components/AdminPortal";
import { getServerSession, isStaffUser } from "@lib/auth";
import { buildPageMetadata } from "@lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Agency Admin Operations | TheTechSpectra",
  description: "Agency operations console for CRM, client projects, snapshots, and support.",
  path: "/admin",
  noindex: true,
});

export default async function AdminPage() {
  const sessionData = await getServerSession();
  if (!sessionData) {
    redirect("/login?next=/admin");
  }

  if (!isStaffUser(sessionData.user)) {
    return (
      <section className="portal-shell">
        <div className="container">
          <div className="portal-card" style={{ maxWidth: 560, margin: "0 auto" }}>
            <span className="p2-badge p2-badge-danger">Access Restricted</span>
            <h1 style={{ fontSize: 26, marginTop: 12 }}>Staff permission required</h1>
            <p style={{ marginTop: 10, fontSize: 14 }}>
              Signed in as <strong>{sessionData.user.email}</strong>. This
              workspace is restricted to authorized agency roles.
            </p>
            <div style={{ marginTop: 18 }}>
              <Link className="btn btn-primary" href="/dashboard">
                Go to Client Portal
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="portal-shell">
      <AdminPortal />
    </section>
  );
}
