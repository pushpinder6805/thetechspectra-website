import AuthForm from "@components/AuthForm";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Sign In | TheTechSpectra Portal",
  description: "Sign in to your TheTechSpectra client or agency portal.",
  path: "/login",
  noindex: true,
});

export default function LoginPage({
  searchParams,
}: {
  searchParams?: { email?: string; next?: string };
}) {
  return (
    <section className="section inner-page">
      <div className="container">
        <AuthForm
          mode="login"
          defaultEmail={searchParams?.email || ""}
          nextPath={searchParams?.next || "/dashboard"}
        />
      </div>
    </section>
  );
}
