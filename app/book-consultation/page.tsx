import ConsultationBookingForm from "@components/ConsultationBookingForm";
import { buildPageMetadata } from "@lib/seo";
import businessConfig from "@config/business.json";

export const metadata = buildPageMetadata({
  title: "Book a Google Business Profile & Local SEO Consultation | TheTechSpectra",
  description:
    "Schedule a timezone-aware consultation for Google Business Profile verification, suspension appeals, multi-location quotes, or custom local SEO scopes.",
  path: "/book-consultation",
});

export default function BookConsultationPage({
  searchParams,
}: {
  searchParams?: { country?: string; need?: string; locations?: string };
}) {
  const calcom15MinUrl =
    businessConfig.calcom15MinUrl || "https://cal.com/thetechspectra/15min";
  const calcom30MinUrl =
    process.env.NEXT_PUBLIC_CALCOM_LINK ||
    businessConfig.calcom30MinUrl ||
    businessConfig.calcomUrl ||
    "https://cal.com/thetechspectra/30min";

  return (
    <section className="section inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">SPECIALIST CONSULTATION</span>
          <h1>Let’s map your local visibility plan.</h1>
          <p>
            Required for suspended profiles, complex verification issues, 4+
            locations, and custom regional quotes—and optional if you want advice
            before direct checkout.
          </p>
        </div>

        <ConsultationBookingForm
          defaultCountry={searchParams?.country || "US"}
          defaultNeed={searchParams?.need || "poor_visibility"}
          defaultLocations={Number(searchParams?.locations || 1)}
          calcom15MinUrl={calcom15MinUrl}
          calcom30MinUrl={calcom30MinUrl}
        />
      </div>
    </section>
  );
}
