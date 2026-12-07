import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uuid,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// 1. Better Auth Core Tables + Staff/Role Extensions
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("customer"),
  staffRoles: jsonb("staff_roles").$type<string[]>().notNull().default([]),
  phone: text("phone"),
  timezone: text("timezone"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ---------------------------------------------------------------------------
// 2. Identity & Tenancy (PDF Page 17)
// ---------------------------------------------------------------------------

export const countries = pgTable("countries", {
  code: text("code").primaryKey(), // US | CA | OTHER
  name: text("name").notNull(),
  currency: text("currency").notNull(), // USD | CAD
  taxLabel: text("tax_label").notNull(),
  supportedForDirectCheckout: boolean("supported_for_direct_checkout")
    .notNull()
    .default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  countryCode: text("country_code").notNull().default("US"),
  billingEmail: text("billing_email").notNull(),
  billingAddress: text("billing_address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const organizationMembers = pgTable(
  "organization_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    memberRole: text("member_role").notNull().default("owner"), // owner | manager | viewer
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    orgUserUnique: uniqueIndex("org_members_org_user_idx").on(
      table.organizationId,
      table.userId,
    ),
  }),
);

export const businesses = pgTable("businesses", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  legalName: text("legal_name").notNull(),
  brandName: text("brand_name").notNull(),
  industry: text("industry"),
  businessType: text("business_type").notNull().default("storefront"), // storefront | service_area | hybrid | online_only
  websiteUrl: text("website_url"),
  bookingUrl: text("booking_url"),
  phone: text("phone"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const businessLocations = pgTable("business_locations", {
  id: uuid("id").defaultRandom().primaryKey(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  locationName: text("location_name").notNull(),
  countryCode: text("country_code").notNull().default("US"),
  stateProvince: text("state_province"),
  city: text("city"),
  addressLine1: text("address_line1"),
  postalCode: text("postal_code"),
  serviceAreas: text("service_areas"),
  addressVisible: boolean("address_visible").notNull().default(true),
  mapsUrl: text("maps_url"),
  existingGbpStatus: text("existing_gbp_status").default("unknown"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// 3. Service Catalog & Versioned Workflow Templates (PDF Pages 5, 9, 17)
// ---------------------------------------------------------------------------

export const services = pgTable("services", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  summary: text("summary").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const packages = pgTable("packages", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(), // business-launch | business-optimize | business-growth | enterprise
  name: text("name").notNull(),
  billingType: text("billing_type").notNull(), // one_time | recurring | custom
  version: integer("version").notNull().default(1),
  tagline: text("tagline").notNull(),
  summary: text("summary").notNull(),
  targetTurnaround: text("target_turnaround").notNull(),
  deliverables: jsonb("deliverables").$type<string[]>().notNull().default([]),
  exclusions: jsonb("exclusions").$type<string[]>().notNull().default([]),
  includedPhases: jsonb("included_phases").$type<number[]>().notNull().default([]),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const packagePrices = pgTable(
  "package_prices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    packageId: uuid("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),
    countryCode: text("country_code").notNull(), // US | CA
    currency: text("currency").notNull(), // USD | CAD
    amountCents: integer("amount_cents").notNull(),
    interval: text("interval").notNull(), // one_time | month
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    pkgCountryUnique: uniqueIndex("pkg_prices_pkg_country_idx").on(
      table.packageId,
      table.countryCode,
    ),
  }),
);

export const workflowTemplates = pgTable("workflow_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  packageSlug: text("package_slug").notNull(),
  version: integer("version").notNull().default(1),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const workflowPhaseTemplates = pgTable("workflow_phase_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  templateId: uuid("template_id")
    .notNull()
    .references(() => workflowTemplates.id, { onDelete: "cascade" }),
  phaseNumber: integer("phase_number").notNull(),
  name: text("name").notNull(),
  targetWindow: text("target_window").notNull(),
  exitCondition: text("exit_condition").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const workflowTaskTemplates = pgTable("workflow_task_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  phaseTemplateId: uuid("phase_template_id")
    .notNull()
    .references(() => workflowPhaseTemplates.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  taskType: text("task_type").notNull().default("agency_work"),
  weight: integer("weight").notNull().default(10),
  isOptional: boolean("is_optional").notNull().default(false),
  customerVisible: boolean("customer_visible").notNull().default(true),
  dueOffsetDays: integer("due_offset_days").notNull().default(2),
  sortOrder: integer("sort_order").notNull().default(1),
});

// ---------------------------------------------------------------------------
// 4. Sales, CRM Leads, Appointments & Proposals (PDF Pages 6, 8, 13, 15)
// ---------------------------------------------------------------------------

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    leadCode: text("lead_code").notNull().unique(),
    source: text("source").notNull(), // free_audit | consultation | eligibility_wizard | contact | custom_quote
    status: text("status").notNull().default("new"), // new | qualified | consultation_booked | proposal_sent | won | lost
    contactName: text("contact_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    businessName: text("business_name").notNull(),
    countryCode: text("country_code").notNull().default("US"),
    businessType: text("business_type"),
    currentNeed: text("current_need"),
    locationsCount: integer("locations_count").notNull().default(1),
    websiteUrl: text("website_url"),
    mapsUrl: text("maps_url"),
    cityServiceArea: text("city_service_area"),
    recommendedPackageSlug: text("recommended_package_slug"),
    auditScore: integer("audit_score"),
    auditResult: jsonb("audit_result").$type<Record<string, unknown>>(),
    attribution: jsonb("attribution").$type<Record<string, unknown>>(),
    notes: text("notes"),
    assignedToUserId: text("assigned_to_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    emailIdx: index("leads_email_idx").on(table.email),
    statusIdx: index("leads_status_idx").on(table.status),
  }),
);

export const appointments = pgTable("appointments", {
  id: uuid("id").defaultRandom().primaryKey(),
  leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
  organizationId: uuid("organization_id").references(() => organizations.id, {
    onDelete: "set null",
  }),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  timezone: text("timezone").notNull().default("America/New_York"),
  scheduledFor: timestamp("scheduled_for"),
  preferredWindow: text("preferred_window"),
  provider: text("provider").notNull().default("internal"), // calcom | internal
  externalBookingId: text("external_booking_id"),
  meetingUrl: text("meeting_url"),
  status: text("status").notNull().default("scheduled"), // scheduled | completed | cancelled | rescheduled
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const proposals = pgTable("proposals", {
  id: uuid("id").defaultRandom().primaryKey(),
  proposalCode: text("proposal_code").notNull().unique(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  packageSlug: text("package_slug").notNull(),
  countryCode: text("country_code").notNull().default("US"),
  currency: text("currency").notNull().default("USD"),
  amountCents: integer("amount_cents").notNull(),
  billingType: text("billing_type").notNull(),
  scopeSummary: text("scope_summary").notNull(),
  status: text("status").notNull().default("draft"), // draft | sent | accepted | expired
  checkoutToken: text("checkout_token").notNull().unique(),
  createdByUserId: text("created_by_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// 5. Commerce: Orders, Order Items, Payments, Invoices, Subscriptions
// ---------------------------------------------------------------------------

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderCode: text("order_code").notNull().unique(), // ORD-2026-00001
    organizationId: uuid("organization_id").references(() => organizations.id, {
      onDelete: "set null",
    }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    paypalOrderId: text("paypal_order_id").unique(),
    paypalPayerId: text("paypal_payer_id"),
    status: text("status").notNull().default("pending"), // pending | paid | failed | partially_refunded | refunded | cancelled
    countryCode: text("country_code").notNull().default("US"),
    currency: text("currency").notNull().default("USD"),
    subtotalCents: integer("subtotal_cents").notNull(),
    taxCents: integer("tax_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    billingDetails: jsonb("billing_details")
      .$type<Record<string, unknown>>()
      .notNull(),
    termsAcceptedAt: timestamp("terms_accepted_at").notNull(),
    authorizationAcceptedAt: timestamp("authorization_accepted_at").notNull(),
    termsVersion: text("terms_version").notNull().default("2026-12"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    statusIdx: index("orders_status_idx").on(table.status),
    orgIdx: index("orders_org_idx").on(table.organizationId),
  }),
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  packageSlug: text("package_slug").notNull(),
  packageVersion: integer("package_version").notNull().default(1),
  packageName: text("package_name").notNull(),
  billingType: text("billing_type").notNull(),
  unitAmountCents: integer("unit_amount_cents").notNull(),
  quantity: integer("quantity").notNull().default(1),
  snapshotInclusions: jsonb("snapshot_inclusions")
    .$type<string[]>()
    .notNull()
    .default([]),
  snapshotExclusions: jsonb("snapshot_exclusions")
    .$type<string[]>()
    .notNull()
    .default([]),
});

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull().default("paypal"),
  providerPaymentIntentId: text("provider_payment_intent_id").unique(),
  providerChargeId: text("provider_charge_id"),
  status: text("status").notNull().default("paid"),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull(),
  paidAt: timestamp("paid_at").notNull().defaultNow(),
  rawSummary: jsonb("raw_summary").$type<Record<string, unknown>>(),
});

export const invoices = pgTable("invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  currency: text("currency").notNull(),
  amountCents: integer("amount_cents").notNull(),
  taxCents: integer("tax_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull(),
  status: text("status").notNull().default("paid"), // draft | open | paid | void | refunded
  hostedInvoiceUrl: text("hosted_invoice_url"),
  issuedAt: timestamp("issued_at").notNull().defaultNow(),
  paidAt: timestamp("paid_at"),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  paypalSubscriptionId: text("paypal_subscription_id").unique(),
  paypalPlanId: text("paypal_plan_id"),
  paypalPayerId: text("paypal_payer_id"),
  packageSlug: text("package_slug").notNull(),
  currency: text("currency").notNull(),
  amountCents: integer("amount_cents").notNull(),
  status: text("status").notNull().default("active"), // active | past_due | grace_period | paused | cancelled
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// 6. Delivery: Projects, Phases, Tasks, Dependencies, Onboarding, Approvals
// ---------------------------------------------------------------------------

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectCode: text("project_code").notNull().unique(), // GBP-US-00001
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => businessLocations.id, { onDelete: "cascade" }),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    packageSlug: text("package_slug").notNull(),
    packageVersion: integer("package_version").notNull().default(1),
    title: text("title").notNull(),
    status: text("status").notNull().default("onboarding_pending"), // onboarding_pending | under_review | in_progress | awaiting_customer | awaiting_google | blocked | qa | ready_for_approval | completed | on_hold | cancelled
    externalDependencyNote: text("external_dependency_note"),
    assignedManagerId: text("assigned_manager_id").references(() => user.id, {
      onDelete: "set null",
    }),
    targetStartDate: timestamp("target_start_date"),
    targetDeliveryDate: timestamp("target_delivery_date"),
    lastCustomerUpdate: text("last_customer_update"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    orgIdx: index("projects_org_idx").on(table.organizationId),
    orderUnique: uniqueIndex("projects_order_location_idx").on(
      table.orderId,
      table.locationId,
    ),
  }),
);

export const projectPhases = pgTable("project_phases", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  phaseNumber: integer("phase_number").notNull(),
  name: text("name").notNull(),
  targetWindow: text("target_window").notNull(),
  status: text("status").notNull().default("pending"), // pending | in_progress | awaiting_customer | awaiting_google | completed | skipped
  exitCondition: text("exit_condition").notNull(),
  summaryNote: text("summary_note"),
  sortOrder: integer("sort_order").notNull(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
});

export const projectTasks = pgTable(
  "project_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    phaseId: uuid("phase_id")
      .notNull()
      .references(() => projectPhases.id, { onDelete: "cascade" }),
    createdByUserId: text("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdByRole: text("created_by_role").notNull().default("staff"), // staff | customer
    assignedToUserId: text("assigned_to_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    description: text("description"),
    taskType: text("task_type").notNull().default("agency_work"), // agency_work | client_request | document_request | approval
    status: text("status").notNull().default("pending"), // pending | in_progress | awaiting_customer | awaiting_google | blocked | review | complete | skipped
    priority: text("priority").notNull().default("medium"), // low | medium | high | urgent
    weight: integer("weight").notNull().default(10),
    isOptional: boolean("is_optional").notNull().default(false),
    customerVisible: boolean("customer_visible").notNull().default(true),
    dueDate: timestamp("due_date"),
    evidenceSummary: text("evidence_summary"),
    internalNotes: text("internal_notes"), // Strictly stripped from customer APIs
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    projectPhaseIdx: index("tasks_project_phase_idx").on(
      table.projectId,
      table.phaseId,
    ),
  }),
);

export const taskDependencies = pgTable("task_dependencies", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => projectTasks.id, { onDelete: "cascade" }),
  dependsOnTaskId: uuid("depends_on_task_id")
    .notNull()
    .references(() => projectTasks.id, { onDelete: "cascade" }),
});

export const onboardingSubmissions = pgTable("onboarding_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  currentStep: integer("current_step").notNull().default(1),
  status: text("status").notNull().default("draft"), // draft | submitted | changes_requested | approved
  version: integer("version").notNull().default(1),
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  missingDetailsNote: text("missing_details_note"),
  submittedAt: timestamp("submitted_at"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const customerApprovals = pgTable("customer_approvals", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  phaseId: uuid("phase_id").references(() => projectPhases.id, {
    onDelete: "set null",
  }),
  taskId: uuid("task_id").references(() => projectTasks.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  approvalType: text("approval_type").notNull().default("general"), // description | categories | media | seo_changes | final_delivery | document_request | general
  proposedContent: text("proposed_content").notNull(),
  status: text("status").notNull().default("pending"), // pending | approved | changes_requested
  customerComment: text("customer_comment"),
  respondedByUserId: text("responded_by_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  respondedAt: timestamp("responded_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// 7. Manual Snapshots, Reports, Metrics, Files & Support (PDF Pages 12, 17)
// ---------------------------------------------------------------------------

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    phaseId: uuid("phase_id").references(() => projectPhases.id, {
      onDelete: "set null",
    }),
    taskId: uuid("task_id").references(() => projectTasks.id, {
      onDelete: "set null",
    }),
    ticketId: uuid("ticket_id"),
    uploadedByUserId: text("uploaded_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    uploaderRole: text("uploader_role").notNull().default("staff"), // staff | customer
    category: text("category").notNull().default("phase_snapshot"), // phase_snapshot | pdf_report | excel_data | before_after_evidence | onboarding_asset | document_request_fulfillment | ticket_attachment
    title: text("title").notNull(),
    description: text("description"),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    blobPathname: text("blob_pathname").notNull(),
    blobUrl: text("blob_url").notNull(),
    customerVisible: boolean("customer_visible").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    projectIdx: index("attachments_project_idx").on(table.projectId),
  }),
);

export const manualMetrics = pgTable("manual_metrics", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  phaseId: uuid("phase_id").references(() => projectPhases.id, {
    onDelete: "set null",
  }),
  snapshotLabel: text("snapshot_label").notNull(), // e.g. "Baseline Audit" | "Month 1 Delivery"
  metricDate: text("metric_date").notNull(), // YYYY-MM-DD
  profileViews: integer("profile_views"),
  callClicks: integer("call_clicks"),
  websiteClicks: integer("website_clicks"),
  directionRequests: integer("direction_requests"),
  trackedKeywordsCount: integer("tracked_keywords_count"),
  avgLocalPackRank: text("avg_local_pack_rank"),
  notes: text("notes"),
  createdByUserId: text("created_by_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const supportTickets = pgTable(
  "support_tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketCode: text("ticket_code").notNull().unique(), // SUP-001
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    createdByUserId: text("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    category: text("category").notNull().default("general"), // general | complaint | document_request | billing | access_help | revision
    priority: text("priority").notNull().default("medium"), // low | medium | high | urgent
    status: text("status").notNull().default("open"), // open | in_progress | awaiting_customer | resolved | closed
    subject: text("subject").notNull(),
    description: text("description").notNull(),
    assignedToUserId: text("assigned_to_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    projectIdx: index("tickets_project_idx").on(table.projectId),
  }),
);

export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  ticketId: uuid("ticket_id").references(() => supportTickets.id, {
    onDelete: "cascade",
  }),
  senderUserId: text("sender_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  senderName: text("sender_name").notNull(),
  senderRole: text("sender_role").notNull().default("customer"), // customer | staff
  isInternalNote: boolean("is_internal_note").notNull().default(false),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
  organizationId: uuid("organization_id").references(() => organizations.id, {
    onDelete: "cascade",
  }),
  projectId: uuid("project_id").references(() => projects.id, {
    onDelete: "cascade",
  }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  actionUrl: text("action_url"),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// 8. Reliability: Webhook Idempotency & Audit Logs (PDF Pages 14, 16, 17)
// ---------------------------------------------------------------------------

export const webhookEvents = pgTable("webhook_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: text("provider").notNull(), // paypal | calcom
  providerEventId: text("provider_event_id").notNull().unique(),
  eventType: text("event_type").notNull(),
  idempotencyKey: text("idempotency_key"),
  status: text("status").notNull().default("received"), // received | processed | failed
  errorMessage: text("error_message"),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorUserId: text("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    organizationId: uuid("organization_id").references(() => organizations.id, {
      onDelete: "set null",
    }),
    projectId: uuid("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    entityIdx: index("audit_entity_idx").on(table.entityType, table.entityId),
  }),
);
