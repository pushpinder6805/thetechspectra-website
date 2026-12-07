import AuthForm from "@components/AuthForm";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Create Portal Account | TheTechSpectra",
  description: "Create your client portal login to manage your local visibility project.",
  path: "/signup",
  noindex: true,
});

export default function SignupPage({
  searchParams,
}: {
  searchParams?: { email?: string; next?: string };
}) {
  return (
    <section className="section inner-page">
      <div className="container">
        <AuthForm
          mode="signup"
          defaultEmail={searchParams?.email || ""}
          nextPath={searchParams?.next || "/dashboard"}
        />
      </div>
    </section>
  );
}
