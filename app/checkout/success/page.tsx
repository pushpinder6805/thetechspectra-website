import CheckoutSuccessView from "@components/CheckoutSuccessView";
import { buildPageMetadata } from "@lib/seo";

export const metadata = buildPageMetadata({
  title: "Order Confirmation | TheTechSpectra",
  description: "Verify your payment confirmation and open your client portal workspace.",
  path: "/checkout/success",
  noindex: true,
});

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams?: { session_id?: string };
}) {
  return (
    <section className="section inner-page">
      <div className="container">
        <CheckoutSuccessView sessionId={searchParams?.session_id || ""} />
      </div>
    </section>
  );
}
