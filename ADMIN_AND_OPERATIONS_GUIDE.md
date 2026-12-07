# TheTechSpectra Phase 2 — Admin, Operations & System Architecture Guide

Complete operational handbook for **THETECHSPECTRA** (`https://www.thetechspectra.com`) covering:
1. Accessing `/admin` & managing roles
2. Step-by-step project review, execution & approval workflow in `/admin`
3. Client Portal (`/dashboard`) Worklenz workflows
4. Leads, Free Audits, Proposals & Cal.com scheduling (`15min` / `30min`)
5. PayPal Checkout, Subscriptions, Webhooks & Switching Sandbox ↔ Live
6. Technical Stack, Database Schema, Private File Storage & Environment Reference

---

## 1. Accessing `/admin` & Staff Permissions

- **URL:** `https://www.thetechspectra.com/admin`
- **Configured Super Admin Email:** Defined in `config/business.json` (`defaultAdminEmails: ["pinder.chaudhary@gmail.com"]`) and optional Vercel env var `ADMIN_EMAILS` (comma-separated).
- **First-time setup for `pinder.chaudhary@gmail.com`:**
  1. Open `https://www.thetechspectra.com/signup?next=%2Fadmin`.
  2. Sign up once with `pinder.chaudhary@gmail.com` and your chosen password (minimum 8 characters).
  3. `lib/auth.ts` (`syncUserPostAuth` & `getServerSession`) automatically promotes matching emails to `role = "super_admin"` with all 9 staff roles (`super_admin`, `sales_manager`, `account_manager`, `gbp_specialist`, `seo_specialist`, `content_specialist`, `qa_reviewer`, `finance_manager`, `support_agent`).
- **Route Protection:** `middleware.ts` checks session cookies before hitting `/dashboard` or `/admin`, and `app/admin/page.tsx` + `/api/admin/*` strictly enforce `isStaffUser()` server-side (`403` for regular clients).

---

## 2. Step-by-Step: How to Review, Execute & Approve a Project in `/admin`

Every paid PayPal order automatically creates:
- An **Order** (`ORD-2026-xxxxx`) and **Invoice** (`INV-2026-xxxxx`)
- An **Organization**, **Business**, and **Location**
- A **Project** (`GBP-US-xxxxx` or `GBP-CA-xxxxx`) starting in status **`onboarding_pending`** with pre-seeded **Phases** & **Weighted Tasks** plus a **Phase 1 Onboarding draft**

Follow these exact steps inside `/admin` → **Projects & Delivery** to take a project from intake to **Approved & Completed**:

### Step 1 — Review & Approve Phase 1 Onboarding
1. Select the client project from **Active Project Workspace** (`#adm-proj-sel`). You can toggle between **List & Workspace** and **Kanban Pipeline** at the top.
2. Check the **Onboarding & Client Approvals** card on the right column:
   - View **Onboarding Status** (`draft`, `submitted`, `changes_requested`, or `approved`) and inspect the submitted JSON (`businessName`, `primaryCategory`, `addressOrArea`, `phone`, `managerAccessConfirmed`, `managerEmailInvited`, etc.). *(Passwords/OTPs/PINs are rejected automatically at API level.)*
   - **If details are missing:** Click **Request Missing Details**, enter a clear note (e.g., *"Please confirm service area ZIP codes and grant Manager access"*). This moves onboarding to `changes_requested`, updates the project status to `awaiting_customer`, emails the client, and preserves their draft without resetting their form.
   - **Once complete:** Click **Approve Onboarding**.
     - **Result:** Onboarding status becomes **`approved`**, project status automatically transitions to **`in_progress`**, and the customer banner updates to `"Phase 1 onboarding approved; execution underway."`

### Step 2 — Work Through Phases, Tasks & Manual Uploads (Worklenz Flow)
*(No Google Business Profile / Places APIs are connected—all audits, optimizations, screenshots, PDFs, and spreadsheets are uploaded manually by your specialists.)*
1. Under **Phases & Tasks** (left column):
   - Change each task dropdown (`pending` → `in_progress` → `review` → `complete` / `skipped`).
   - Required tasks have weights; weighted completion percentage (`0%` → `100%`) recalculates live across both `/admin` and the client's `/dashboard`.
   - Use **Add Agency Task or Milestone** at the bottom of the card to add custom tasks (`agency_work`, `approval`, `document_request`, or `client_request`, with optional `Internal Staff Only` visibility).
   - Update each **Phase** dropdown (`pending` → `in_progress` → `completed`).
2. Under **Upload Snapshot, PDF, or Excel** (right column):
   - Choose the **Phase**, **Category** (`Profile Snapshot`, `PDF Report`, `Excel / CSV Data Sheet`, or `Before & After Evidence`), **Title**, and **Visibility** (`Visible to Customer` vs `Internal Staff Only`), attach your file (`.png`, `.jpg`, `.pdf`, `.xlsx`, `.xls`, `.csv`, `.docx`, up to 25 MB), and click **Upload Deliverable**.
   - Files upload to **Private Vercel Blob** (`thetechspectra-files`) and can only be downloaded via authenticated `/api/files/[id]`.
3. Under **Record snapshot metrics** (right column):
   - Enter manual metrics (`Baseline`, `Month 1`, etc.): date, profile views, call clicks, website clicks, tracked keywords, and average Map Pack position.

### Step 3 — Request Client Sign-Off Before Finalizing
1. Scroll to **Request client approval** (inside **Onboarding & Client Approvals**):
   - Select **Approval Type**:
     - `Business Description Copy`
     - `Categories & Services`
     - `Website / Local SEO Changes`
     - `Final Delivery & Handover`
   - Enter **Approval title** and **Proposed content**, then click **Send Approval Request**.
   - **Result:** Moves project status to **`awaiting_customer`**, emails the client, and adds an interactive approval card in `/dashboard` (**Approvals** tab).
2. The client reviews in `/dashboard` and clicks **Approve** or **Request Changes** (with optional comment). Their response and comment appear immediately under **Client Approval Requests** in `/admin`, and an email notification is sent to `notificationToEmail`.

### Step 4 — Handle Client Requests, Complaints & Support Tickets
1. Clients can create custom tasks/document requests under `/dashboard` (**Phases & Tasks**) and raise complaints/questions under **Tickets & Complaints**.
2. In `/admin` → **Tickets & Complaints**, filter tickets (`open`, `in_progress`, `awaiting_customer`, `resolved`, `closed`), update status, post public replies to the customer, or check **Private internal staff note (hidden from customer)** for team-only notes.

### Step 5 — Final QA & Project Approval / Completion
1. Verify all required phase tasks and client approval items are complete (`100%`).
2. Optionally set Project status to **`qa`** during internal review, or click **`Mark Ready for Approval`** (`status: "ready_for_approval"`) and send a **`Final Delivery & Handover`** approval request if you want explicit client final sign-off.
3. Click **`Approve & Complete Project`** (sets `status: "completed"` and updates `lastCustomerUpdate`) or use **Save Project Status** to record external dependency notes (e.g., `awaiting_google` while waiting on Google verification/reinstatement review).
4. For **Business Growth** monthly cancellations: once a customer cancels in `/dashboard` (`Manage PayPal Autopay` / `Cancel Plan`) or a PayPal cancellation webhook arrives, prepare final report exports and remove agency Google Business Profile Manager access promptly.

---

## 3. CRM Leads, Free Audits, Proposals & Cal.com Scheduling

- **Free Google Business Profile Audit (`/free-google-business-profile-audit`):** Calls `/api/audit`, inspects live public website HTML tags (HTTPS, `<title>`, meta description, H1, mobile viewport, phone link, `LocalBusiness` JSON-LD) while marking private Google Business Profile metrics honestly as `Unavailable (manual review)`, creates a `LEAD-xxxxx` record, and emails confirmation.
- **Consultation Booking (`/book-consultation`):**
  - **15-Min Discovery / Audit Call:** `https://cal.com/thetechspectra/15min`
  - **30-Min Strategy Consultation:** `https://cal.com/thetechspectra/30min`
  - Form submission logs a `LEAD-xxxxx` + `Appointment` in Postgres and sends confirmation emails with both Cal.com links.
- **Sending Custom Proposals (`/admin` → CRM & Leads):**
  - Pick package (`Business Launch`, `Business Optimize`, `Business Growth`), region (`US`/`CA`), custom USD/CAD price, and scope summary, then click **Email Proposal & Checkout Link**.

---

## 4. PayPal Integration, Webhooks & Sandbox ↔ Live Switching

All payment processing uses **PayPal REST API v1/v2** (`lib/paypal.ts`):
- **One-Time Packages (`Business Launch`, `Business Optimize`, + add-ons):** Orders v2 (`POST /v2/checkout/orders` with `landing_page: "LOGIN"`, no password/email pre-lock, server-side `capturePayPalOrder` on `/checkout/success` and webhook).
- **Monthly Subscriptions (`Business Growth`):** Catalog Products v1 + Billing Plans v1 (automatically provisioned per currency `USD`/`CAD` and cached) + Subscriptions v1 (`POST /v1/billing/subscriptions`, plus in-portal cancellation via `POST /v1/billing/subscriptions/{id}/cancel`).
- **Webhook Endpoint:** `https://www.thetechspectra.com/api/webhooks/paypal`
  - Verified server-side via `POST /v1/notifications/verify-webhook-signature`.
  - Deduplicated in `webhook_events` by unique `provider_event_id`.
  - Handles: `CHECKOUT.ORDER.APPROVED`, `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED`, `BILLING.SUBSCRIPTION.ACTIVATED`, `PAYMENT.SALE.COMPLETED`, `BILLING.SUBSCRIPTION.PAYMENT.FAILED`, `BILLING.SUBSCRIPTION.CANCELLED`, `BILLING.SUBSCRIPTION.SUSPENDED`, `BILLING.SUBSCRIPTION.EXPIRED`.

### Switching Between PayPal Sandbox & Live on Vercel
In **Vercel Dashboard → `thetechspectra-website` → Settings → Environment Variables**:
- **Production (`www.thetechspectra.com`):** Set `PAYPAL_MODE` (`live` or `sandbox`), `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, and `PAYPAL_WEBHOOK_ID` from your chosen **Live** or **Sandbox** Merchant app at [developer.paypal.com](https://developer.paypal.com), then trigger a **Production Redeploy**.
- **Preview & Development:** Keep Sandbox credentials scoped to Preview/Development so branch/local tests never charge real cards.

*(PayPal India note: India Merchant accounts only accept cross-border non-India buyer payments and auto-settle in INR with FIRA; complete PAN/Video KYC and configure RBI Purpose Code `P1007` or `P0802`/`P0807`.)*

---

## 5. Technical Stack & Key Files

- **Framework:** Next.js 14 App Router (`tsconfig.json`, `next.config.js`, `middleware.ts`)
- **Database:** Neon Serverless Postgres + Drizzle ORM (`db/index.ts`, `db/schema.ts`, `db/seed.ts`)
  - Auth: `user`, `session`, `account`, `verification` (Better Auth in `lib/auth.ts`)
  - Catalog/Workflow: `countries`, `services`, `packages`, `country_package_prices`, `addons`, `workflow_templates`, `workflow_phase_templates`, `workflow_task_templates`
  - CRM/Commerce: `leads`, `appointments`, `proposals`, `orders`, `order_items`, `payments`, `invoices`, `subscriptions`
  - Worklenz Portal: `organizations`, `organization_members`, `businesses`, `business_locations`, `projects`, `project_phases`, `project_tasks`, `onboarding_submissions`, `customer_approvals`, `attachments`, `manual_metrics`, `support_tickets`, `messages`, `notifications`
  - Reliability: `webhook_events`, `audit_logs`
- **File Storage:** Private Vercel Blob (`thetechspectra-files`) uploaded via `/api/files/upload` and streamed only after auth + tenant/staff verification via `/api/files/[id]`.
- **Business Configuration:** `config/business.json` (legal name `THETECHSPECTRA`, billing address `Meerpur Kotla, Tehsil Nahan, Sirmour, HP, India`, Cal.com links, admin emails, disclosures, refund & cancellation terms).
- **Email:** Gmail SMTP via Nodemailer (`lib/mailer.ts` using `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `CONTACT_FROM`, `CONTACT_TO`).
