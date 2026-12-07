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
  searchParams?: {
    token?: string;
    order_id?: string;
    subscription_id?: string;
    order_code?: string;
  };
}) {
  return (
    <section className="section inner-page">
      <div className="container">
        <CheckoutSuccessView
          token={searchParams?.token || searchParams?.order_id || ""}
          subscriptionId={searchParams?.subscription_id || ""}
          orderCode={searchParams?.order_code || ""}
        />
      </div>
    </section>
  );
}
