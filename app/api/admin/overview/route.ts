import { asc, desc } from "drizzle-orm";
import { getDb, schema } from "@db/index";
import { getServerSession, hasStaffRole, isStaffUser } from "@lib/auth";
import { calculateProjectProgress } from "@lib/workflows";

export const runtime = "nodejs";

export async function GET() {
  const sessionData = await getServerSession();
  if (!sessionData) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isStaffUser(sessionData.user)) {
    return Response.json({ error: "Forbidden — staff role required" }, { status: 403 });
  }

  const db = getDb();
  const [
    leadsList,
    appointmentsList,
    proposalsList,
    ordersList,
    invoicesList,
    subsList,
    projectsList,
    phasesList,
    tasksList,
    onboardingsList,
    approvalsList,
    filesList,
    metricsList,
    ticketsList,
    messagesList,
    orgsList,
    businessesList,
    locationsList,
    usersList,
    webhooksList,
    auditsList,
  ] = await Promise.all([
    db.select().from(schema.leads).orderBy(desc(schema.leads.createdAt)),
    db.select().from(schema.appointments).orderBy(desc(schema.appointments.createdAt)),
    db.select().from(schema.proposals).orderBy(desc(schema.proposals.createdAt)),
    db.select().from(schema.orders).orderBy(desc(schema.orders.createdAt)),
    db.select().from(schema.invoices).orderBy(desc(schema.invoices.issuedAt)),
    db.select().from(schema.subscriptions).orderBy(desc(schema.subscriptions.createdAt)),
    db.select().from(schema.projects).orderBy(desc(schema.projects.createdAt)),
    db.select().from(schema.projectPhases).orderBy(asc(schema.projectPhases.sortOrder)),
    db.select().from(schema.projectTasks).orderBy(asc(schema.projectTasks.createdAt)),
    db.select().from(schema.onboardingSubmissions),
    db.select().from(schema.customerApprovals).orderBy(desc(schema.customerApprovals.createdAt)),
    db.select().from(schema.attachments).orderBy(desc(schema.attachments.createdAt)),
    db.select().from(schema.manualMetrics).orderBy(desc(schema.manualMetrics.metricDate)),
    db.select().from(schema.supportTickets).orderBy(desc(schema.supportTickets.createdAt)),
    db.select().from(schema.messages).orderBy(asc(schema.messages.createdAt)),
    db.select().from(schema.organizations),
    db.select().from(schema.businesses),
    db.select().from(schema.businessLocations),
    db
      .select({
        id: schema.user.id,
        name: schema.user.name,
        email: schema.user.email,
        role: schema.user.role,
        staffRoles: schema.user.staffRoles,
      })
      .from(schema.user),
    db
      .select({
        id: schema.webhookEvents.id,
        provider: schema.webhookEvents.provider,
        providerEventId: schema.webhookEvents.providerEventId,
        eventType: schema.webhookEvents.eventType,
        status: schema.webhookEvents.status,
        errorMessage: schema.webhookEvents.errorMessage,
        processedAt: schema.webhookEvents.processedAt,
        createdAt: schema.webhookEvents.createdAt,
      })
      .from(schema.webhookEvents)
      .orderBy(desc(schema.webhookEvents.createdAt))
      .limit(40),
    db
      .select()
      .from(schema.auditLogs)
      .orderBy(desc(schema.auditLogs.createdAt))
      .limit(60),
  ]);

  const enrichedProjects = projectsList.map((project) => {
    const pPhases = phasesList.filter((ph) => ph.projectId === project.id);
    const pTasks = tasksList.filter((t) => t.projectId === project.id);
    return {
      ...project,
      organization: orgsList.find((o) => o.id === project.organizationId) || null,
      business: businessesList.find((b) => b.id === project.businessId) || null,
      location: locationsList.find((l) => l.id === project.locationId) || null,
      progress: calculateProjectProgress(pTasks),
      phases: pPhases.map((ph) => ({
        ...ph,
        tasks: pTasks.filter((t) => t.phaseId === ph.id),
        attachments: filesList
          .filter((f) => f.projectId === project.id && f.phaseId === ph.id)
          .map(({ blobUrl: _u, ...rest }) => rest),
      })),
      onboarding: onboardingsList.find((o) => o.projectId === project.id) || null,
      approvals: approvalsList.filter((a) => a.projectId === project.id),
      attachments: filesList
        .filter((f) => f.projectId === project.id)
        .map(({ blobUrl: _u, ...rest }) => rest),
      metrics: metricsList.filter((m) => m.projectId === project.id),
      tickets: ticketsList.filter((tk) => tk.projectId === project.id),
      messages: messagesList.filter((m) => m.projectId === project.id),
    };
  });

  const canViewFinance = hasStaffRole(sessionData.user, ["finance_manager", "super_admin"]);
  const paidOrders = ordersList.filter((o) => o.status === "paid");

  return Response.json({
    user: {
      id: sessionData.user.id,
      name: sessionData.user.name,
      email: sessionData.user.email,
      role: sessionData.user.role,
      staffRoles: sessionData.user.staffRoles,
    },
    stats: {
      totalLeads: leadsList.length,
      openTickets: ticketsList.filter((t) => t.status !== "closed" && t.status !== "resolved").length,
      activeProjects: projectsList.filter((p) => p.status !== "completed" && p.status !== "cancelled").length,
      paidOrdersCount: paidOrders.length,
      paidRevenueUsdCents: canViewFinance
        ? paidOrders
            .filter((o) => o.currency === "USD")
            .reduce((acc, o) => acc + o.totalCents, 0)
        : null,
      paidRevenueCadCents: canViewFinance
        ? paidOrders
            .filter((o) => o.currency === "CAD")
            .reduce((acc, o) => acc + o.totalCents, 0)
        : null,
      activeSubscriptions: subsList.filter((s) => s.status === "active").length,
    },
    leads: leadsList,
    appointments: appointmentsList,
    proposals: proposalsList,
    projects: enrichedProjects,
    orders: canViewFinance ? ordersList : [],
    invoices: canViewFinance ? invoicesList : [],
    subscriptions: canViewFinance ? subsList : [],
    users: usersList,
    webhookEvents: webhooksList,
    auditLogs: auditsList,
  });
}
