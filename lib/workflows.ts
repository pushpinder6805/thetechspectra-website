import crypto from "crypto";
import { and, asc, eq } from "drizzle-orm";
import { getDb, schema } from "@db/index";
import { ensureCatalogSeeded } from "@db/seed";
import { getPackageBySlug, PHASE_BLUEPRINTS, type CountryCode } from "@lib/catalog";
import { isStaffUser } from "@lib/auth";
import { sendTransactionalEmail, getAgencyNotificationEmail } from "@lib/mailer";
import businessConfig from "@config/business.json";

export interface ProgressSummary {
  percent: number;
  completedWeight: number;
  totalWeight: number;
  completedRequiredTasks: number;
  totalRequiredTasks: number;
  externalWaitingTasks: number;
  customerActionTasks: number;
}

/**
 * Computes weighted project progress per PDF Page 9:
 * Progress = completed required task weight / total applicable required task weight.
 * Excludes optional and skipped tasks; counts external/customer waits separately.
 */
export function calculateProjectProgress(
  tasks: Array<{
    status: string;
    weight: number;
    isOptional: boolean;
  }>,
): ProgressSummary {
  let totalWeight = 0;
  let completedWeight = 0;
  let totalRequiredTasks = 0;
  let completedRequiredTasks = 0;
  let externalWaitingTasks = 0;
  let customerActionTasks = 0;

  for (const t of tasks) {
    if (t.status === "awaiting_google") externalWaitingTasks += 1;
    if (t.status === "awaiting_customer") customerActionTasks += 1;
    if (t.isOptional || t.status === "skipped") continue;

    totalRequiredTasks += 1;
    totalWeight += t.weight || 10;
    if (t.status === "complete") {
      completedRequiredTasks += 1;
      completedWeight += t.weight || 10;
    }
  }

  const percent =
    totalWeight > 0 ? Math.round((completedWeight / totalWeight) * 100) : 0;

  return {
    percent,
    completedWeight,
    totalWeight,
    completedRequiredTasks,
    totalRequiredTasks,
    externalWaitingTasks,
    customerActionTasks,
  };
}

export function slugifyOrg(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "business"}-${crypto.randomBytes(3).toString("hex")}`;
}

export function generateCode(prefix: string): string {
  const rand = crypto.randomInt(10000, 99999);
  return `${prefix}-${rand}`;
}

export async function recordAuditLog(params: {
  actorUserId?: string | null;
  organizationId?: string | null;
  projectId?: string | null;
  entityType: string;
  entityId: string;
  action: string;
  metadata?: Record<string, unknown>;
}) {
  const db = getDb();
  await db.insert(schema.auditLogs).values({
    actorUserId: params.actorUserId ?? null,
    organizationId: params.organizationId ?? null,
    projectId: params.projectId ?? null,
    entityType: params.entityType,
    entityId: params.entityId,
    action: params.action,
    metadata: params.metadata ?? {},
  });
}

export async function canAccessProject(
  user: { id: string; role?: string | null; staffRoles?: string[] | null },
  projectId: string,
): Promise<{
  allowed: boolean;
  isStaff: boolean;
  project?: typeof schema.projects.$inferSelect;
}> {
  const db = getDb();
  const [project] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, projectId))
    .limit(1);

  if (!project) return { allowed: false, isStaff: false };
  if (isStaffUser(user)) {
    return { allowed: true, isStaff: true, project };
  }

  const [membership] = await db
    .select()
    .from(schema.organizationMembers)
    .where(
      and(
        eq(schema.organizationMembers.organizationId, project.organizationId),
        eq(schema.organizationMembers.userId, user.id),
      ),
    )
    .limit(1);

  return {
    allowed: Boolean(membership),
    isStaff: false,
    project: membership ? project : undefined,
  };
}

/**
 * Idempotent fulfillment pipeline executed after verified PayPal checkout/webhook:
 * Payment confirmed -> Order + Invoice -> Organization/Business/Location -> Project + Phases + Tasks.
 */
export async function fulfillPaidOrder(params: {
  orderId: string;
  payerId?: string | null;
  transactionId?: string | null;
  paypalOrderId?: string | null;
  subscriptionId?: string | null;
  paypalPlanId?: string | null;
  nextBillingTime?: Date | null;
  amountPaidCents?: number | null;
  currency?: string | null;
  hostedInvoiceUrl?: string | null;
}) {
  const db = getDb();
  await ensureCatalogSeeded();

  const [order] = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.id, params.orderId))
    .limit(1);

  if (!order) {
    throw new Error(`Order ${params.orderId} not found.`);
  }

  const billing = (order.billingDetails || {}) as Record<string, any>;
  const contactEmail = String(billing.email || "").trim().toLowerCase();
  const contactName = String(billing.contactName || "Client").trim();
  const businessName = String(billing.businessName || `${contactName} Business`).trim();
  const countryCode = (order.countryCode || "US") as CountryCode;
  const businessType = String(billing.businessType || "storefront");
  const phone = billing.phone ? String(billing.phone) : null;
  const websiteUrl = billing.websiteUrl ? String(billing.websiteUrl) : null;
  const mapsUrl = billing.mapsUrl ? String(billing.mapsUrl) : null;
  const city = billing.city ? String(billing.city) : null;
  const stateProvince = billing.stateProvince ? String(billing.stateProvince) : null;
  const addressLine1 = billing.addressLine1 ? String(billing.addressLine1) : null;
  const postalCode = billing.postalCode ? String(billing.postalCode) : null;

  // 1. Mark order paid
  await db
    .update(schema.orders)
    .set({
      status: "paid",
      paypalOrderId: params.paypalOrderId || order.paypalOrderId,
      paypalPayerId: params.payerId || order.paypalPayerId,
      updatedAt: new Date(),
    })
    .where(eq(schema.orders.id, order.id));

  // 2. Payment record (idempotent on providerPaymentIntentId)
  if (params.transactionId) {
    await db
      .insert(schema.payments)
      .values({
        orderId: order.id,
        provider: "paypal",
        providerPaymentIntentId: params.transactionId,
        providerChargeId: params.paypalOrderId || params.subscriptionId || null,
        status: "paid",
        amountCents: params.amountPaidCents ?? order.totalCents,
        currency: (params.currency || order.currency).toUpperCase(),
        paidAt: new Date(),
        rawSummary: { payerId: params.payerId || null },
      })
      .onConflictDoNothing();
  } else {
    const existingPayment = await db
      .select()
      .from(schema.payments)
      .where(eq(schema.payments.orderId, order.id))
      .limit(1);
    if (existingPayment.length === 0) {
      await db.insert(schema.payments).values({
        orderId: order.id,
        provider: "paypal",
        providerChargeId: params.paypalOrderId || params.subscriptionId || null,
        status: "paid",
        amountCents: params.amountPaidCents ?? order.totalCents,
        currency: (params.currency || order.currency).toUpperCase(),
        paidAt: new Date(),
      });
    }
  }

  // 3. Organization + member link
  let organizationId = order.organizationId;
  if (!organizationId) {
    const existingOrgs = contactEmail
      ? await db
          .select()
          .from(schema.organizations)
          .where(eq(schema.organizations.billingEmail, contactEmail))
          .limit(1)
      : [];

    if (existingOrgs.length > 0) {
      organizationId = existingOrgs[0].id;
    } else {
      const [createdOrg] = await db
        .insert(schema.organizations)
        .values({
          name: businessName,
          slug: slugifyOrg(businessName),
          countryCode,
          billingEmail: contactEmail || "client@example.com",
          billingAddress: [addressLine1, city, stateProvince, postalCode, countryCode]
            .filter(Boolean)
            .join(", "),
        })
        .returning({ id: schema.organizations.id });
      organizationId = createdOrg.id;
    }

    await db
      .update(schema.orders)
      .set({ organizationId })
      .where(eq(schema.orders.id, order.id));
  }

  // Link user if matching account exists
  let userId = order.userId;
  if (!userId && contactEmail) {
    const [existingUser] = await db
      .select()
      .from(schema.user)
      .where(eq(schema.user.email, contactEmail))
      .limit(1);
    if (existingUser) {
      userId = existingUser.id;
      await db
        .update(schema.orders)
        .set({ userId })
        .where(eq(schema.orders.id, order.id));
    }
  }

  if (userId) {
    await db
      .insert(schema.organizationMembers)
      .values({
        organizationId,
        userId,
        memberRole: "owner",
      })
      .onConflictDoNothing();
  }

  // 4. Invoice (idempotent per order)
  const existingInvoice = await db
    .select()
    .from(schema.invoices)
    .where(eq(schema.invoices.orderId, order.id))
    .limit(1);

  if (existingInvoice.length === 0) {
    await db.insert(schema.invoices).values({
      invoiceNumber: order.orderCode.replace("ORD-", "INV-"),
      orderId: order.id,
      organizationId,
      currency: order.currency,
      amountCents: order.subtotalCents,
      taxCents: order.taxCents,
      totalCents: order.totalCents,
      status: "paid",
      hostedInvoiceUrl: params.hostedInvoiceUrl || null,
      issuedAt: new Date(),
      paidAt: new Date(),
    });
  }

  // 5. Business + Location
  let [business] = await db
    .select()
    .from(schema.businesses)
    .where(eq(schema.businesses.organizationId, organizationId))
    .limit(1);

  if (!business) {
    [business] = await db
      .insert(schema.businesses)
      .values({
        organizationId,
        legalName: businessName,
        brandName: businessName,
        businessType,
        websiteUrl,
        phone,
      })
      .returning();
  }

  let [location] = await db
    .select()
    .from(schema.businessLocations)
    .where(eq(schema.businessLocations.businessId, business.id))
    .limit(1);

  if (!location) {
    [location] = await db
      .insert(schema.businessLocations)
      .values({
        businessId: business.id,
        organizationId,
        locationName: city ? `${businessName} — ${city}` : businessName,
        countryCode,
        stateProvince,
        city,
        addressLine1,
        postalCode,
        addressVisible: businessType !== "service_area",
        mapsUrl,
      })
      .returning();
  }

  // 6. Order item + Subscription if recurring
  const [item] = await db
    .select()
    .from(schema.orderItems)
    .where(eq(schema.orderItems.orderId, order.id))
    .limit(1);

  const packageSlug = item?.packageSlug || "business-optimize";
  const pkgDef = getPackageBySlug(packageSlug);

  if (params.subscriptionId) {
    await db
      .insert(schema.subscriptions)
      .values({
        organizationId,
        orderId: order.id,
        paypalSubscriptionId: params.subscriptionId,
        paypalPlanId: params.paypalPlanId || null,
        paypalPayerId: params.payerId || null,
        packageSlug,
        currency: order.currency,
        amountCents: order.totalCents,
        status: "active",
        currentPeriodStart: new Date(),
        currentPeriodEnd: params.nextBillingTime || null,
      })
      .onConflictDoNothing();
  }

  // 7. Create Project + Phases + Tasks idempotently
  const [existingProject] = await db
    .select()
    .from(schema.projects)
    .where(
      and(
        eq(schema.projects.orderId, order.id),
        eq(schema.projects.locationId, location.id),
      ),
    )
    .limit(1);

  if (existingProject) {
    return { order, project: existingProject, created: false };
  }

  const projectPrefix = countryCode === "CA" ? "GBP-CA" : "GBP-US";
  const projectCode = generateCode(projectPrefix);

  const [project] = await db
    .insert(schema.projects)
    .values({
      projectCode,
      organizationId,
      businessId: business.id,
      locationId: location.id,
      orderId: order.id,
      packageSlug,
      packageVersion: item?.packageVersion || 1,
      title: `${businessName} — ${pkgDef?.name || item?.packageName || "Local Visibility"}`,
      status: "onboarding_pending",
      lastCustomerUpdate: "Order confirmed. Complete Phase 1 onboarding to unlock profile work.",
      targetStartDate: new Date(),
    })
    .returning();

  // Instantiate contracted phases & tasks from seeded workflow template (fallback to PHASE_BLUEPRINTS)
  const [tpl] = await db
    .select()
    .from(schema.workflowTemplates)
    .where(eq(schema.workflowTemplates.packageSlug, packageSlug))
    .limit(1);

  if (tpl) {
    const tplPhases = await db
      .select()
      .from(schema.workflowPhaseTemplates)
      .where(eq(schema.workflowPhaseTemplates.templateId, tpl.id))
      .orderBy(asc(schema.workflowPhaseTemplates.sortOrder));

    for (let pIndex = 0; pIndex < tplPhases.length; pIndex += 1) {
      const tPhase = tplPhases[pIndex];
      const [createdPhase] = await db
        .insert(schema.projectPhases)
        .values({
          projectId: project.id,
          phaseNumber: tPhase.phaseNumber,
          name: tPhase.name,
          targetWindow: tPhase.targetWindow,
          status: pIndex === 0 ? "in_progress" : "pending",
          exitCondition: tPhase.exitCondition,
          sortOrder: tPhase.sortOrder,
          startedAt: pIndex === 0 ? new Date() : null,
        })
        .returning();

      const tplTasks = await db
        .select()
        .from(schema.workflowTaskTemplates)
        .where(eq(schema.workflowTaskTemplates.phaseTemplateId, tPhase.id))
        .orderBy(asc(schema.workflowTaskTemplates.sortOrder));

      for (const tTask of tplTasks) {
        const dueDate = new Date(Date.now() + tTask.dueOffsetDays * 86400 * 1000);
        await db.insert(schema.projectTasks).values({
          projectId: project.id,
          phaseId: createdPhase.id,
          createdByRole: "staff",
          title: tTask.title,
          description: tTask.description,
          taskType: tTask.taskType,
          status: "pending",
          priority: "medium",
          weight: tTask.weight,
          isOptional: tTask.isOptional,
          customerVisible: tTask.customerVisible,
          dueDate,
        });
      }
    }
  } else {
    const includedNums = pkgDef?.includedPhases || [1, 2, 5];
    const blueprints = PHASE_BLUEPRINTS.filter((b) =>
      includedNums.includes(b.phaseNumber),
    );
    for (let i = 0; i < blueprints.length; i += 1) {
      const bp = blueprints[i];
      const [createdPhase] = await db
        .insert(schema.projectPhases)
        .values({
          projectId: project.id,
          phaseNumber: bp.phaseNumber,
          name: bp.name,
          targetWindow: bp.targetWindow,
          status: i === 0 ? "in_progress" : "pending",
          exitCondition: bp.exitCondition,
          sortOrder: i + 1,
          startedAt: i === 0 ? new Date() : null,
        })
        .returning();

      for (const t of bp.tasks) {
        await db.insert(schema.projectTasks).values({
          projectId: project.id,
          phaseId: createdPhase.id,
          createdByRole: "staff",
          title: t.title,
          description: t.description,
          taskType: "agency_work",
          status: "pending",
          priority: "medium",
          weight: t.weight,
          isOptional: Boolean(t.isOptional),
          customerVisible: true,
          dueDate: new Date(Date.now() + t.dueOffsetDays * 86400 * 1000),
        });
      }
    }
  }

  // Initial onboarding submission draft pre-populated with checkout details
  await db.insert(schema.onboardingSubmissions).values({
    projectId: project.id,
    organizationId,
    currentStep: 1,
    status: "draft",
    version: 1,
    data: {
      accountName: contactName,
      accountEmail: contactEmail,
      accountPhone: phone || "",
      businessLegalName: businessName,
      countryCode,
      stateProvince: stateProvince || "",
      city: city || "",
      addressLine1: addressLine1 || "",
      postalCode: postalCode || "",
      businessModel: businessType,
      websiteUrl: websiteUrl || "",
      mapsUrl: mapsUrl || "",
    },
  });

  if (userId) {
    await db.insert(schema.notifications).values({
      userId,
      organizationId,
      projectId: project.id,
      title: `Project ${projectCode} created — complete Phase 1 onboarding`,
      body: `Your ${pkgDef?.name || "package"} workspace is ready. Complete your structured onboarding form and delegated Google Business Profile Manager access check to begin.`,
      actionUrl: `/dashboard?project=${project.id}&tab=onboarding`,
    });
  }

  await recordAuditLog({
    actorUserId: userId,
    organizationId,
    projectId: project.id,
    entityType: "project",
    entityId: project.id,
    action: "project_provisioned_from_order",
    metadata: {
      orderCode: order.orderCode,
      projectCode,
      packageSlug,
    },
  });

  const onboardingUrl = `${businessConfig.siteUrl}/dashboard?project=${project.id}&tab=onboarding`;
  if (contactEmail) {
    await sendTransactionalEmail({
      to: contactEmail,
      subject: `Order confirmed (${order.orderCode}) — ${projectCode} workspace ready`,
      text: [
        `Hi ${contactName},`,
        "",
        `Thank you for your order (${order.orderCode}) for ${businessName}.`,
        `Project ID: ${projectCode}`,
        `Package: ${pkgDef?.name || packageSlug}`,
        "",
        `Next step: Sign in or create your client portal account using ${contactEmail} and complete Phase 1 onboarding:`,
        onboardingUrl,
        "",
        "Access Policy Reminder: Never share your Google password, OTP, or recovery codes. You retain primary ownership of your Google Business Profile.",
      ].join("\n"),
    });
  }

  await sendTransactionalEmail({
    to: getAgencyNotificationEmail(),
    subject: `[New Paid Order] ${order.orderCode} • ${businessName} (${projectCode})`,
    text: `New paid order ${order.orderCode} (${packageSlug}) for ${businessName} (${contactEmail}). Project ${projectCode} created in Neon.`,
  });

  return { order, project, created: true };
}
