export type CountryCode = "US" | "CA" | "OTHER";
export type CurrencyCode = "USD" | "CAD";

export interface PackageCatalogItem {
  slug: "business-launch" | "business-optimize" | "business-growth" | "enterprise";
  name: string;
  badge: string;
  tagline: string;
  summary: string;
  billingType: "one_time" | "recurring" | "custom";
  targetTurnaround: string;
  prices: {
    US: { amountCents: number; display: string; currency: "USD"; intervalLabel: string };
    CA: { amountCents: number; display: string; currency: "CAD"; intervalLabel: string };
  };
  includedPhases: number[];
  deliverables: string[];
  exclusions: string[];
  recommendedFor: string;
}

export interface AddonCatalogItem {
  slug: string;
  name: string;
  priceUsLabel: string;
  priceCaLabel: string;
  priceUsdCents: number | null;
  priceCadCents: number | null;
  billingType: "one_time" | "recurring" | "custom";
  description: string;
}

export interface PhaseBlueprint {
  phaseNumber: number;
  name: string;
  targetWindow: string;
  agencyWork: string;
  exitCondition: string;
  tasks: Array<{
    title: string;
    description: string;
    weight: number;
    isOptional?: boolean;
    dueOffsetDays: number;
  }>;
}

export const PACKAGES: PackageCatalogItem[] = [
  {
    slug: "business-launch",
    name: "Business Launch",
    badge: "Setup & verification",
    tagline: "Get eligible local businesses listed, claimed, and structured cleanly.",
    summary:
      "Done-for-you Google Business Profile creation or claiming, accurate business configuration, delegated access hygiene, and guided verification support.",
    billingType: "one_time",
    targetTurnaround: "3–7 business days after prerequisites",
    prices: {
      US: { amountCents: 19900, display: "US$199", currency: "USD", intervalLabel: "one-time" },
      CA: { amountCents: 27900, display: "CA$279", currency: "CAD", intervalLabel: "one-time" },
    },
    includedPhases: [1, 2, 5],
    deliverables: [
      "Eligibility & duplicate-listing review before profile updates",
      "Profile creation or ownership/manager access setup",
      "Core business details, primary & secondary categories, services, and hours",
      "Logo & initial storefront/team photo structure",
      "Owner-guided verification assistance (video/postcard/phone per Google)",
      "Basic profile completeness optimization & final completion snapshot report",
    ],
    exclusions: [
      "Google verification approval timing (controlled solely by Google)",
      "Guaranteed Map Pack rankings or suspension appeals for policy-violating listings",
      "Ongoing monthly posting, review responses, or multi-location bulk pricing",
    ],
    recommendedFor: "New or unlisted businesses that need clean setup and verification guidance.",
  },
  {
    slug: "business-optimize",
    name: "Business Optimize",
    badge: "Most popular one-time",
    tagline: "Turn an existing listing into a conversion-ready local search asset.",
    summary:
      "Deep profile audit, category and service optimization, local keyword & competitor baseline, website/NAP alignment, review strategy, and before-and-after evidence.",
    billingType: "one_time",
    targetTurnaround: "7–14 business days after prerequisites",
    prices: {
      US: { amountCents: 39900, display: "US$399", currency: "USD", intervalLabel: "one-time" },
      CA: { amountCents: 54900, display: "CA$549", currency: "CAD", intervalLabel: "one-time" },
    },
    includedPhases: [1, 2, 3, 4, 5],
    deliverables: [
      "Full profile audit & policy completeness report",
      "Primary/secondary categories, approved business description, services & products",
      "Hours, attributes, booking links, and approved photo structure",
      "Competitor comparison & up to 10 target local keywords mapped to services",
      "Local ranking baseline & consistent geographic snapshot",
      "Website on-page local SEO & NAP consistency audit with recommendations",
      "Genuine, non-incentivized review acquisition & response playbook",
      "Before-and-after PDF/Excel evidence package in your client portal",
    ],
    exclusions: [
      "Ongoing monthly posts or continuous citation monitoring after delivery",
      "Guaranteed #1 or top-three Maps ranking",
      "Fake addresses, keyword-stuffed names, or incentivized/gated reviews",
    ],
    recommendedFor: "Verified businesses with weak local visibility or incomplete profile optimization.",
  },
  {
    slug: "business-growth",
    name: "Business Growth",
    badge: "Ongoing monthly",
    tagline: "Continuous profile management, local SEO tracking, and monthly reporting.",
    summary:
      "Hands-on recurring management with up to 4 Google posts/month, review monitoring with approved replies, citation tracking, manual snapshots, and monthly executive reports.",
    billingType: "recurring",
    targetTurnaround: "Monthly delivery cycle (no mandatory lock-in)",
    prices: {
      US: { amountCents: 29900, display: "US$299", currency: "USD", intervalLabel: "/month" },
      CA: { amountCents: 39900, display: "CA$399", currency: "CAD", intervalLabel: "/month" },
    },
    includedPhases: [1, 2, 3, 4, 5, 6],
    deliverables: [
      "Ongoing profile management, seasonal hours, and service updates",
      "Monthly local keyword & visibility snapshot tracking",
      "Up to 4 policy-compliant Google Business Profile updates/posts per month",
      "Review monitoring and client-approved review responses",
      "NAP & directory citation monitoring and cleanup tracking",
      "Monthly PDF & spreadsheet performance report + portal support queue",
    ],
    exclusions: [
      "Initial full setup or complex suspension remediation (billed separately if required)",
      "Paid Google Ads media spend",
      "Guaranteed rankings or guaranteed call volume",
    ],
    recommendedFor: "Service businesses ready for consistent monthly local visibility growth.",
  },
  {
    slug: "enterprise",
    name: "Enterprise & Multi-Location",
    badge: "4+ locations / custom",
    tagline: "Multi-branch rollouts, franchises, and custom local SEO operations.",
    summary:
      "Tailored multi-location scopes, bulk profile governance, dedicated account management, local landing page templates, and volume pricing.",
    billingType: "custom",
    targetTurnaround: "Custom rollout schedule",
    prices: {
      US: { amountCents: 0, display: "Custom quote", currency: "USD", intervalLabel: "multi-location" },
      CA: { amountCents: 0, display: "Custom quote", currency: "CAD", intervalLabel: "multi-location" },
    },
    includedPhases: [1, 2, 3, 4, 5, 6],
    deliverables: [
      "Multi-location audit & governance across 4+ branches or franchises",
      "Standardized category, UTM, and service taxonomy",
      "Custom local landing pages & technical schema rollout",
      "Dedicated account manager and consolidated executive reporting",
    ],
    exclusions: [
      "Priced individually after consultation and location verification",
    ],
    recommendedFor: "Businesses with 4+ locations, franchises, or markets outside the US & Canada.",
  },
];

export const ADDONS: AddonCatalogItem[] = [
  {
    slug: "detailed-profile-audit",
    name: "Detailed profile audit",
    priceUsLabel: "$79",
    priceCaLabel: "CA$109",
    priceUsdCents: 7900,
    priceCadCents: 10900,
    billingType: "one_time",
    description: "Deeper diagnostics, competitor comparison, and prioritized action plan.",
  },
  {
    slug: "verification-troubleshooting",
    name: "Verification troubleshooting",
    priceUsLabel: "$99–199",
    priceCaLabel: "CA$139–279",
    priceUsdCents: 9900,
    priceCadCents: 13900,
    billingType: "one_time",
    description: "Structured evidence preparation and owner-led re-verification guidance.",
  },
  {
    slug: "suspension-appeal-assistance",
    name: "Suspension appeal assistance",
    priceUsLabel: "From $199",
    priceCaLabel: "From CA$279",
    priceUsdCents: null,
    priceCadCents: null,
    billingType: "custom",
    description: "Policy audit, documentation checklist, and reinstatement appeal package.",
  },
  {
    slug: "citation-creation-cleanup",
    name: "Citation creation and cleanup",
    priceUsLabel: "From $149",
    priceCaLabel: "From CA$209",
    priceUsdCents: 14900,
    priceCadCents: 20900,
    billingType: "one_time",
    description: "Name, address, and phone consistency updates across key local directories.",
  },
  {
    slug: "business-description-content",
    name: "Business description and content",
    priceUsLabel: "$79",
    priceCaLabel: "CA$109",
    priceUsdCents: 7900,
    priceCadCents: 10900,
    billingType: "one_time",
    description: "Compliance-checked profile copy, service descriptions, and Q&A starter pack.",
  },
  {
    slug: "local-landing-page",
    name: "Local landing page development",
    priceUsLabel: "From $299",
    priceCaLabel: "From CA$419",
    priceUsdCents: null,
    priceCadCents: null,
    billingType: "custom",
    description: "Fast, conversion-focused city or service landing page linked from your Google Business Profile.",
  },
  {
    slug: "small-business-website",
    name: "Small business website development",
    priceUsLabel: "From $599",
    priceCaLabel: "From CA$829",
    priceUsdCents: null,
    priceCadCents: null,
    billingType: "custom",
    description: "Complete Next.js local business website built for calls, bookings, and trust.",
  },
  {
    slug: "advanced-website-seo",
    name: "Advanced website SEO",
    priceUsLabel: "From $399/month",
    priceCaLabel: "From CA$549/month",
    priceUsdCents: null,
    priceCadCents: null,
    billingType: "custom",
    description: "Ongoing technical SEO, service-page expansion, and local authority building.",
  },
];

export const PHASE_BLUEPRINTS: PhaseBlueprint[] = [
  {
    phaseNumber: 1,
    name: "Onboarding",
    targetWindow: "1–2 business days",
    agencyWork:
      "Confirm payment, eligibility, business requirements, brand assets, and delegated Manager access.",
    exitCondition: "Mandatory onboarding form data and delegated access validated.",
    tasks: [
      {
        title: "Verify payment, scope & business eligibility",
        description: "Confirm business model eligibility (storefront/service area/hybrid) and package snapshot.",
        weight: 10,
        dueOffsetDays: 1,
      },
      {
        title: "Review structured onboarding submission & assets",
        description: "Validate business identity, hours, service areas, logo, and storefront/team photos.",
        weight: 15,
        dueOffsetDays: 2,
      },
      {
        title: "Confirm delegated Google Business Profile Manager access (no passwords)",
        description: "Guide client to invite agency manager email while retaining primary ownership.",
        weight: 15,
        dueOffsetDays: 2,
      },
    ],
  },
  {
    phaseNumber: 2,
    name: "Setup / Remediation",
    targetWindow: "2–5 business days",
    agencyWork:
      "Find, create, or claim profile, configure core details, guide verification, and record Google status.",
    exitCondition: "Contracted setup tasks done and current Google status documented.",
    tasks: [
      {
        title: "Audit existing Maps listing & duplicate check",
        description: "Confirm there are no conflicting duplicate profiles or address policy issues.",
        weight: 15,
        dueOffsetDays: 3,
      },
      {
        title: "Configure real-world business details & visibility rules",
        description: "Apply exact legal/DBA name, address visibility (storefront vs SAB), phone, and website.",
        weight: 15,
        dueOffsetDays: 4,
      },
      {
        title: "Verification preparation & status snapshot",
        description: "Prepare evidence checklist and guide owner-led Google verification if required.",
        weight: 20,
        dueOffsetDays: 5,
      },
    ],
  },
  {
    phaseNumber: 3,
    name: "Profile Optimization",
    targetWindow: "3–5 business days",
    agencyWork:
      "Optimize categories, approved description, services/products, hours, photos, and profile completeness.",
    exitCondition: "Optimization checklist and client copy/media approvals complete.",
    tasks: [
      {
        title: "Primary & secondary category alignment",
        description: "Select accurate primary and secondary Google Business Profile categories matched to priority revenue services.",
        weight: 15,
        dueOffsetDays: 6,
      },
      {
        title: "Draft & obtain approval on business description & services",
        description: "Submit compliance-checked profile description and structured service catalog for client approval.",
        weight: 15,
        dueOffsetDays: 7,
      },
      {
        title: "Update hours, holiday schedule, links & approved photos",
        description: "Publish clean storefront, team, and work photographs with UTM-tagged links.",
        weight: 15,
        dueOffsetDays: 8,
      },
    ],
  },
  {
    phaseNumber: 4,
    name: "Local SEO",
    targetWindow: "5–10 business days",
    agencyWork:
      "Keyword and competitor research, local ranking baseline, NAP/citation consistency, and website SEO recommendations.",
    exitCondition: "Agreed SEO changes, baseline snapshots, and citation spreadsheet delivered.",
    tasks: [
      {
        title: "Local keyword & competitor benchmark (up to 10 terms)",
        description: "Map high-intent local search terms to services/cities and compare top local competitors.",
        weight: 20,
        dueOffsetDays: 10,
      },
      {
        title: "Baseline visibility snapshot & NAP consistency audit",
        description: "Capture geographic baseline snapshot and upload NAP/citation correction spreadsheet.",
        weight: 20,
        dueOffsetDays: 12,
      },
      {
        title: "Website on-page local SEO & review playbook",
        description: "Deliver schema/on-page recommendations and genuine, non-incentivized review workflow.",
        weight: 15,
        dueOffsetDays: 14,
      },
    ],
  },
  {
    phaseNumber: 5,
    name: "QA & Delivery",
    targetWindow: "1–2 business days",
    agencyWork:
      "Final quality checks, upload before/after PDF & Excel evidence package, resolve fixes, and request handover acceptance.",
    exitCondition: "Deliverables uploaded and accepted or closed under agreed terms.",
    tasks: [
      {
        title: "Internal QA & Google policy compliance check",
        description: "Verify every profile field, NAP alignment, and link integrity before delivery.",
        weight: 15,
        dueOffsetDays: 15,
      },
      {
        title: "Upload final before/after PDF & spreadsheet report",
        description: "Attach before-and-after snapshots, Excel deliverables, and open dependency notes in portal.",
        weight: 20,
        dueOffsetDays: 16,
      },
      {
        title: "Client deliverable review & sign-off",
        description: "Send final approval request for client sign-off and handover.",
        weight: 10,
        dueOffsetDays: 17,
      },
    ],
  },
  {
    phaseNumber: 6,
    name: "Ongoing Growth",
    targetWindow: "Monthly cycle",
    agencyWork:
      "Profile updates, review monitoring with approved replies, up to 4 monthly posts, citation monitoring, and monthly PDF/Excel reports.",
    exitCondition: "Monthly deliverables uploaded and next billing cycle initialized.",
    tasks: [
      {
        title: "Publish monthly Google Business Profile posts (up to 4 compliant updates)",
        description: "Draft and publish seasonal offers, project highlights, and service updates.",
        weight: 25,
        dueOffsetDays: 25,
      },
      {
        title: "Review monitoring & approved reply drafts",
        description: "Track incoming reviews and publish policy-safe, owner-approved responses.",
        weight: 20,
        dueOffsetDays: 28,
      },
      {
        title: "Upload monthly visibility snapshot & executive PDF/Excel report",
        description: "Deliver monthly views, calls, website click trends, and keyword snapshots in portal.",
        weight: 25,
        dueOffsetDays: 30,
      },
    ],
  },
];

export interface IndustryItem {
  slug: string;
  name: string;
  headline: string;
  summary: string;
  keyFocus: string[];
  typicalPackage: "business-optimize" | "business-growth" | "business-launch";
}

export const INDUSTRIES: IndustryItem[] = [
  {
    slug: "plumbers",
    name: "Plumbers",
    headline: "Google Business Profile & Local SEO for Plumbers",
    summary: "Capture urgent emergency calls and local service-area searches without fake addresses or spammy names.",
    keyFocus: ["Service-area business compliance", "Emergency & drain service taxonomy", "Call-focused profile structure"],
    typicalPackage: "business-optimize",
  },
  {
    slug: "hvac",
    name: "HVAC & Heating/Cooling",
    headline: "Google Business Profile & Local SEO for HVAC Contractors",
    summary: "Stand out across seasonal AC repair, furnace installation, and maintenance queries in your metro area.",
    keyFocus: ["Seasonal service & post cadence", "Heating/AC category tuning", "Service city coverage & NAP alignment"],
    typicalPackage: "business-growth",
  },
  {
    slug: "electricians",
    name: "Electricians",
    headline: "Google Business Profile & Local SEO for Electricians",
    summary: "Turn local residential and commercial electrical searches into verified phone calls and quote requests.",
    keyFocus: ["Licensed contractor verification readiness", "Panel upgrade & EV charger service entries", "Consistent local citations"],
    typicalPackage: "business-optimize",
  },
  {
    slug: "roofers",
    name: "Roofers",
    headline: "Google Business Profile & Local SEO for Roofing Companies",
    summary: "Build verified trust with authentic job-site photos, inspection service pages, and compliant review workflows.",
    keyFocus: ["Inspection & storm-repair service lists", "Before/after project photography", "Verification & duplicate cleanup"],
    typicalPackage: "business-optimize",
  },
  {
    slug: "cleaners",
    name: "Cleaning Services",
    headline: "Google Business Profile & Local SEO for Cleaning Businesses",
    summary: "Structure home, office, and move-out cleaning services clearly for recurring neighborhood bookings.",
    keyFocus: ["Service-area radius configuration", "Residential vs commercial service breakdown", "Review response playbook"],
    typicalPackage: "business-launch",
  },
  {
    slug: "landscapers",
    name: "Landscapers & Lawn Care",
    headline: "Google Business Profile & Local SEO for Landscapers",
    summary: "Win spring, summer, and snow-removal local intent with seasonal attributes and clear service areas.",
    keyFocus: ["Seasonal service menus & photos", "City-targeted landing page alignment", "Monthly update posts"],
    typicalPackage: "business-growth",
  },
  {
    slug: "healthcare",
    name: "Dentists, Clinics & Med Spas",
    headline: "Google Business Profile & Local SEO for Healthcare & Clinics",
    summary: "Present practitioner listings, booking links, insurance notes, and accurate clinic hours cleanly.",
    keyFocus: ["Practitioner vs clinic profile governance", "Booking link & UTM tracking", "Compliance-safe patient review workflow"],
    typicalPackage: "business-growth",
  },
  {
    slug: "restaurants",
    name: "Restaurants & Hospitality",
    headline: "Google Business Profile & Local SEO for Restaurants",
    summary: "Keep menus, holiday hours, dine-in/takeout attributes, and dish photos accurate for local diners.",
    keyFocus: ["Menu, ordering & reservation links", "Holiday & special hours updates", "High-impact food & ambiance media"],
    typicalPackage: "business-growth",
  },
  {
    slug: "automotive",
    name: "Auto Repair & Detailing",
    headline: "Google Business Profile & Local SEO for Auto Repair Shops",
    summary: "Help local drivers find your shop for brake, tire, diagnostics, and detailing services quickly.",
    keyFocus: ["Storefront verification & signage evidence", "Specific repair service breakdown", "Trust-building review replies"],
    typicalPackage: "business-optimize",
  },
  {
    slug: "real-estate",
    name: "Real Estate & Legal Services",
    headline: "Google Business Profile & Local SEO for Real Estate & Law Firms",
    summary: "Establish compliant local authority for brokerages, property managers, and neighborhood practices.",
    keyFocus: ["Office staffing & eligibility compliance", "Practice-area categories & service copy", "Local citation & website schema alignment"],
    typicalPackage: "business-optimize",
  },
];

export const SERVICE_PAGES: Record<
  string,
  {
    slug: string;
    eyebrow: string;
    h1: string;
    seoTitle: string;
    metaDescription: string;
    lead: string;
    recommendedPackage: "business-launch" | "business-optimize" | "business-growth" | "enterprise";
    requiresConsultationFirst?: boolean;
    highlights: string[];
    checklist: string[];
  }
> = {
  "google-business-profile-services": {
    slug: "google-business-profile-services",
    eyebrow: "LOCAL VISIBILITY SERVICES • US & CANADA",
    h1: "Google Business Profile Optimization & Google Maps Services",
    seoTitle: "Google Business Profile Optimization & Maps Setup Services | TheTechSpectra",
    metaDescription:
      "Get professional Google Business Profile setup, Maps optimization, verification guidance and ongoing management for your local business. Fixed-price setup and monthly options available.",
    lead: "Productized, transparent local visibility services for service businesses and storefronts across the United States and Canada. Google Business Profile itself is free—you pay for experienced execution, clean structure, and measurable portal deliverables.",
    recommendedPackage: "business-optimize",
    highlights: [
      "Fixed-scope US$ & CA$ pricing with clear deliverables and exclusions",
      "Worklenz-style client portal with phase snapshots, PDF/Excel reports, and task requests",
      "Delegated Manager access only—you always keep primary listing ownership",
    ],
    checklist: [
      "Free preliminary website & visibility audit before committing",
      "Eligibility & policy check prior to checkout",
      "Phased delivery with before-and-after evidence and client approval gates",
    ],
  },
  "google-business-profile-setup": {
    slug: "google-business-profile-setup",
    eyebrow: "GOOGLE BUSINESS PROFILE SETUP & VERIFICATION",
    h1: "Google Business Profile Setup & Claiming Service",
    seoTitle: "Google Business Profile Setup & Claiming Service | TheTechSpectra",
    metaDescription:
      "Professional Google Business Profile creation, listing claiming, category setup, and verification assistance for eligible US and Canadian local businesses.",
    lead: "Launch your local presence the right way without duplicate listings, suspended addresses, or messy categories. Designed for new or unclaimed eligible businesses.",
    recommendedPackage: "business-launch",
    highlights: [
      "Business eligibility and duplicate listing check prior to submission",
      "Accurate storefront or service-area configuration per Google policy",
      "Owner-led verification checklist and evidence preparation",
    ],
    checklist: [
      "Business Launch fixed at US$199 / CA$279 one-time",
      "Includes Phase 1 onboarding, Phase 2 setup/verification, and Phase 5 QA handover",
      "Completion report and snapshot uploaded directly to your portal",
    ],
  },
  "google-business-profile-optimization": {
    slug: "google-business-profile-optimization",
    eyebrow: "PROFILE OPTIMIZATION & LOCAL BASELINE",
    h1: "Google Business Profile Optimization Service",
    seoTitle: "Google Business Profile Optimization & Maps Ranking Baseline | TheTechSpectra",
    metaDescription:
      "Optimize your Google Business Profile categories, services, description, photos, NAP citations, and local SEO baseline with transparent before-and-after reporting.",
    lead: "Having a verified listing is only half the battle. We audit every field, align primary and secondary categories, build out structured services, and deliver a local SEO baseline.",
    recommendedPackage: "business-optimize",
    highlights: [
      "Competitor comparison and up to 10 high-intent local keywords",
      "Approved business description, services, attributes, and media structure",
      "Website on-page SEO & NAP consistency audit + review playbook",
    ],
    checklist: [
      "Business Optimize fixed at US$399 / CA$549 one-time",
      "Full 5-phase delivery with before/after PDF and spreadsheet deliverables",
      "No guaranteed rankings—real deliverables and transparent evidence",
    ],
  },
  "google-business-profile-management": {
    slug: "google-business-profile-management",
    eyebrow: "RECURRING GOOGLE BUSINESS PROFILE MANAGEMENT",
    h1: "Ongoing Google Business Profile Management",
    seoTitle: "Ongoing Google Business Profile Management & Reporting | TheTechSpectra",
    metaDescription:
      "Monthly Google Business Profile management including compliant posts, review monitoring, citation tracking, and transparent PDF/Excel reports. No long-term lock-in.",
    lead: "Keep your Google Business Profile active, accurate, and competitive every month with consistent updates, monitored reviews, and clear portal reporting.",
    recommendedPackage: "business-growth",
    highlights: [
      "Up to 4 policy-compliant Google Business Profile updates/posts per month",
      "Review monitoring with client-approved response templates",
      "Monthly snapshot tracking, citation monitoring, and executive reports",
    ],
    checklist: [
      "Business Growth at US$299/month (US) or CA$399/month (Canada)",
      "Cancel any time before the next cycle with full asset handover",
      "Request extra tasks, documents, or revisions directly in your portal",
    ],
  },
  "google-maps-seo": {
    slug: "google-maps-seo",
    eyebrow: "GOOGLE MAPS SEO",
    h1: "Google Maps SEO & Local Pack Visibility",
    seoTitle: "Google Maps SEO & Local Search Visibility Services | TheTechSpectra",
    metaDescription:
      "Strengthen your Google Maps visibility through category precision, service relevance, consistent local citations, website alignment, and authentic review workflows.",
    lead: "Local Map Pack visibility is earned through relevance, proximity signals, prominence, and accurate data—not shortcuts or keyword-stuffed business names.",
    recommendedPackage: "business-optimize",
    highlights: [
      "Service-to-keyword mapping across core service areas",
      "Website LocalBusiness schema & NAP alignment recommendations",
      "Competitor gap audit and consistent baseline tracking snapshots",
    ],
    checklist: [
      "Compliant with Google local ranking & representation policies",
      "Includes baseline and post-optimization snapshot comparisons",
      "Supports ongoing Business Growth monthly management",
    ],
  },
  "google-business-profile-verification-help": {
    slug: "google-business-profile-verification-help",
    eyebrow: "VERIFICATION GUIDANCE",
    h1: "Google Business Profile Verification Help & Readiness",
    seoTitle: "Google Business Profile Verification Assistance & Readiness | TheTechSpectra",
    metaDescription:
      "Get expert guidance preparing signage, registration evidence, and profile accuracy for Google Business Profile video, postcard, or document verification.",
    lead: "Google selects the verification method and retains final approval—we help ensure your business details, eligibility, and supporting documentation are ready before you submit.",
    recommendedPackage: "business-launch",
    requiresConsultationFirst: true,
    highlights: [
      "Pre-verification audit of business name, address, and category compliance",
      "Document & video-verification walkthrough checklist for the business owner",
      "Consultation-first triage for stuck or rejected verifications",
    ],
    checklist: [
      "Owner retains full control—we never ask for Google passwords or OTP codes",
      "Available via Business Launch or Verification Troubleshooting add-on ($99–199)",
      "Recommended to book a consultation first for multi-attempt verification issues",
    ],
  },
  "google-business-profile-reinstatement": {
    slug: "google-business-profile-reinstatement",
    eyebrow: "SUSPENSION & APPEAL TRIAGE",
    h1: "Google Business Profile Reinstatement & Suspension Help",
    seoTitle: "Google Business Profile Suspension & Reinstatement Help | TheTechSpectra",
    metaDescription:
      "Structured policy audit, violation remediation, and official evidence compilation for suspended Google Business Profiles. Consultation required before purchase.",
    lead: "Suspended profiles require careful policy diagnosis before submitting an appeal. We inspect the listing, correct policy triggers, and assemble clean official proof for your appeal.",
    recommendedPackage: "business-optimize",
    requiresConsultationFirst: true,
    highlights: [
      "Policy compliance audit covering address, signage, name, and duplicate issues",
      "Evidence checklist (business registration, utility bills, storefront proof)",
      "Mandatory consultation review prior to paid remediation",
    ],
    checklist: [
      "Google controls reinstatement approval—we offer honest, policy-compliant assistance",
      "Custom scoping starting from US$199 depending on suspension complexity",
      "Full portal tracking of evidence uploads and appeal milestones",
    ],
  },
  "local-seo-services": {
    slug: "local-seo-services",
    eyebrow: "BROADER LOCAL SEO & WEBSITES",
    h1: "Local SEO & Small Business Website Alignment",
    seoTitle: "Local SEO Services & Website Optimization for Local Businesses | TheTechSpectra",
    metaDescription:
      "Connect your Google Business Profile with a fast, search-ready local website, LocalBusiness schema, city landing pages, and clean directory citations.",
    lead: "Google Maps works best when backed by a fast website that confirms your services, cities, phone number, and structured LocalBusiness schema—especially for online-only or multi-city brands.",
    recommendedPackage: "business-optimize",
    highlights: [
      "Technical website SEO, LocalBusiness JSON-LD schema, and speed checks",
      "City & service landing page development (optional add-on from $299)",
      "Citation cleanup and consistent Name, Address, Phone alignment",
    ],
    checklist: [
      "Ideal standalone option for online-only businesses ineligible for Google Business Profile",
      "Built on clean Next.js/modern web standards by TheTechSpectra engineers",
      "Track website SEO tasks and deliverables inside your client workspace",
    ],
  },
};

export function recommendPackage(input: {
  country: CountryCode;
  businessType: "storefront" | "service_area" | "hybrid" | "online_only";
  currentNeed: "not_listed" | "poor_visibility" | "verification_issue" | "suspended" | "monthly_management";
  locationsCount: number;
}): {
  recommendedPackageSlug: PackageCatalogItem["slug"];
  route: "direct_checkout" | "consultation_required" | "ineligible_website_seo";
  headline: string;
  explanation: string;
} {
  if (input.businessType === "online_only") {
    return {
      recommendedPackageSlug: "business-optimize",
      route: "ineligible_website_seo",
      headline: "Online-only businesses are generally ineligible for Google Business Profile",
      explanation:
        "Google Business Profile requires in-person contact or a staffed service area. We recommend booking a free consultation to review eligibility or starting with Website Local SEO instead.",
    };
  }

  if (input.country === "OTHER" || input.locationsCount >= 4) {
    return {
      recommendedPackageSlug: "enterprise",
      route: "consultation_required",
      headline: "Custom Consultation & Quote Recommended",
      explanation:
        input.locationsCount >= 4
          ? "Businesses with 4 or more locations qualify for multi-location governance and custom volume pricing."
          : "Regions outside the US and Canada receive a tailored consultation and custom quotation.",
    };
  }

  if (input.currentNeed === "suspended" || input.currentNeed === "verification_issue") {
    return {
      recommendedPackageSlug:
        input.currentNeed === "verification_issue" ? "business-launch" : "business-optimize",
      route: "consultation_required",
      headline:
        input.currentNeed === "suspended"
          ? "Consultation Required Before Suspension Appeal Purchase"
          : "Consultation Recommended for Verification Issues",
      explanation:
        "Suspensions, ownership disputes, and failed verification cases require an eligibility and policy review before checkout so you only pay for a viable path.",
    };
  }

  if (input.currentNeed === "not_listed") {
    return {
      recommendedPackageSlug: "business-launch",
      route: "direct_checkout",
      headline: "Recommended: Business Launch",
      explanation:
        "Includes duplicate check, listing creation/claiming, core category/service configuration, owner-guided verification support, and completion report.",
    };
  }

  if (input.currentNeed === "monthly_management") {
    return {
      recommendedPackageSlug: "business-growth",
      route: "direct_checkout",
      headline: "Recommended: Business Growth",
      explanation:
        "Ongoing monthly Google Business Profile management with up to 4 posts/month, review monitoring with approved replies, snapshot tracking, and monthly reporting.",
    };
  }

  return {
    recommendedPackageSlug: "business-optimize",
    route: "direct_checkout",
    headline: "Recommended: Business Optimize",
    explanation:
      "Full profile audit, optimization, competitor & 10-keyword baseline, NAP/website SEO audit, review strategy, and before-and-after evidence.",
  };
}

export function getPackageBySlug(slug: string): PackageCatalogItem | undefined {
  return PACKAGES.find((pkg) => pkg.slug === slug);
}

export function formatCents(cents: number, currency: CurrencyCode): string {
  const amount = (cents / 100).toFixed(cents % 100 === 0 ? 0 : 2);
  return currency === "CAD" ? `CA$${amount}` : `US$${amount}`;
}
