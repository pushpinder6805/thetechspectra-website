import CheckoutView from "@components/CheckoutView";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Checkout | TheTechSpectra",
  description: "Secure Stripe checkout for Google Business Profile & Local SEO packages.",
  path: "/checkout",
  noindex: true,
});

export default function CheckoutPage({
  searchParams,
}: {
  searchParams?: {
    package?: string;
    country?: string;
    addon?: string;
    cancelled?: string;
  };
}) {
  return (
    <section className="section inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">SECURE CHECKOUT</span>
          <h1>Confirm scope &amp; start your project.</h1>
          <p>
            Review deliverables, exclusions, and authorization terms before
            completing payment through Stripe.
          </p>
        </div>

        <CheckoutView
          initialPackage={searchParams?.package || "business-optimize"}
          initialCountry={searchParams?.country === "CA" ? "CA" : "US"}
          initialAddon={searchParams?.addon || ""}
          cancelled={searchParams?.cancelled === "1"}
        />
      </div>
    </section>
  );
}
