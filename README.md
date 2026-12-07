<h1 align="center">TheTechSpectra Website</h1>
<p align="center">Agency platform for custom digital products, AI integrations, Google Business Profile &amp; Local SEO services (US &amp; Canada), PayPal checkout, and Worklenz-style client delivery portal built on Next.js 14, Neon Postgres, Better Auth, and Private Vercel Blob.</p>

## Architecture & Key Modules

- **Public Website & SEO Funnels:** Homepage, AI Integration, Open Source, Blog, Industries (`/industries/*`), Google Business Profile Services (`/google-business-profile-services`), Eligibility & Path Recommender, US/Canada localized `/pricing`, `/us`, `/ca`, `/free-google-business-profile-audit`, `/book-consultation` (Cal.com `15min` & `30min`), and legal pages (`/privacy-policy`, `/terms`, `/refund-policy`).
- **Dynamic SEO & Discovery:** `app/sitemap.ts`, `app/robots.ts`, `public/llms.txt`, `public/humans.txt`, canonical tags, `og-cover.png`, and JSON-LD structured data configured for `https://www.thetechspectra.com`.
- **PayPal Checkout & Subscriptions:** `lib/paypal.ts`, `app/api/checkout/route.ts`, `app/api/webhooks/paypal/route.ts`, and `app/api/portal/billing-portal/route.ts`.
- **Worklenz Client Portal (`/dashboard`) & Agency Admin (`/admin`):** Weighted phased progress tracking, Phase 1 onboarding without password collection, custom client requests/tasks, manual snapshots/PDF/Excel uploads in Private Vercel Blob (`/api/files/upload`, `/api/files/[id]`), client approval sign-offs, metrics tracking, and support tickets.

## Documentation

- **[ADMIN_AND_OPERATIONS_GUIDE.md](./ADMIN_AND_OPERATIONS_GUIDE.md)** — Complete step-by-step instructions for accessing `/admin`, approving onboarding, executing phases, uploading deliverables, sending client approvals, completing projects, managing PayPal Sandbox ↔ Live, and database/API reference.
- **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)** — Visual palette, typography, spacing, and UI component guidelines.
- **[CONTACT_SETUP.md](./CONTACT_SETUP.md)** — Gmail SMTP transactional email configuration.

## Local Development

```bash
npm install
npx vercel env pull .env.local --yes
npx tsc --noEmit && npm run build
npm run dev
```

## Database & Seed Commands

```bash
npm run db:push
npm run db:seed
```
