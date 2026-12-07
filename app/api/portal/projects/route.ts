import { asc, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@db/index";
import { getServerSession, isStaffUser } from "@lib/auth";
import { calculateProjectProgress } from "@lib/workflows";

export const runtime = "nodejs";

export async function GET() {
  const sessionData = await getServerSession();
  if (!sessionData) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const currentUser = sessionData.user;

  const memberships = await db
    .select()
    .from(schema.organizationMembers)
    .where(eq(schema.organizationMembers.userId, currentUser.id));

  const orgIds = memberships.map((m) => m.organizationId);

  let orgs: (typeof schema.organizations.$inferSelect)[] = [];
  if (orgIds.length > 0) {
    orgs = await db
      .select()
      .from(schema.organizations)
      .where(inArray(schema.organizations.id, orgIds));
  }

  const userProjects =
    orgIds.length > 0
      ? await db
          .select()
          .from(schema.projects)
          .where(inArray(schema.projects.organizationId, orgIds))
          .orderBy(desc(schema.projects.createdAt))
      : [];

  const projectIds = userProjects.map((p) => p.id);

  const [
    phases,
    tasks,
    onboardings,
    approvals,
    files,
    metrics,
    tickets,
    msgs,
    ordersList,
    invoicesList,
    subsList,
    notifs,
    businessesList,
    locationsList,
  ] = await Promise.all([
    projectIds.length > 0
      ? db
          .select()
          .from(schema.projectPhases)
          .where(inArray(schema.projectPhases.projectId, projectIds))
          .orderBy(asc(schema.projectPhases.sortOrder))
      : Promise.resolve([]),
    projectIds.length > 0
      ? db
          .select()
          .from(schema.projectTasks)
          .where(inArray(schema.projectTasks.projectId, projectIds))
          .orderBy(asc(schema.projectTasks.createdAt))
      : Promise.resolve([]),
    projectIds.length > 0
      ? db
          .select()
          .from(schema.onboardingSubmissions)
          .where(inArray(schema.onboardingSubmissions.projectId, projectIds))
      : Promise.resolve([]),
    projectIds.length > 0
      ? db
          .select()
          .from(schema.customerApprovals)
          .where(inArray(schema.customerApprovals.projectId, projectIds))
          .orderBy(desc(schema.customerApprovals.createdAt))
      : Promise.resolve([]),
    projectIds.length > 0
      ? db
          .select()
          .from(schema.attachments)
          .where(inArray(schema.attachments.projectId, projectIds))
          .orderBy(desc(schema.attachments.createdAt))
      : Promise.resolve([]),
    projectIds.length > 0
      ? db
          .select()
          .from(schema.manualMetrics)
          .where(inArray(schema.manualMetrics.projectId, projectIds))
          .orderBy(desc(schema.manualMetrics.metricDate))
      : Promise.resolve([]),
    projectIds.length > 0
      ? db
          .select()
          .from(schema.supportTickets)
          .where(inArray(schema.supportTickets.projectId, projectIds))
          .orderBy(desc(schema.supportTickets.createdAt))
      : Promise.resolve([]),
    projectIds.length > 0
      ? db
          .select()
          .from(schema.messages)
          .where(inArray(schema.messages.projectId, projectIds))
          .orderBy(asc(schema.messages.createdAt))
      : Promise.resolve([]),
    orgIds.length > 0
      ? db
          .select()
          .from(schema.orders)
          .where(inArray(schema.orders.organizationId, orgIds))
          .orderBy(desc(schema.orders.createdAt))
      : Promise.resolve([]),
    orgIds.length > 0
      ? db
          .select()
          .from(schema.invoices)
          .where(inArray(schema.invoices.organizationId, orgIds))
          .orderBy(desc(schema.invoices.issuedAt))
      : Promise.resolve([]),
    orgIds.length > 0
      ? db
          .select()
          .from(schema.subscriptions)
          .where(inArray(schema.subscriptions.organizationId, orgIds))
          .orderBy(desc(schema.subscriptions.createdAt))
      : Promise.resolve([]),
    db
      .select()
      .from(schema.notifications)
      .where(eq(schema.notifications.userId, currentUser.id))
      .orderBy(desc(schema.notifications.createdAt)),
    orgIds.length > 0
      ? db
          .select()
          .from(schema.businesses)
          .where(inArray(schema.businesses.organizationId, orgIds))
      : Promise.resolve([]),
    orgIds.length > 0
      ? db
          .select()
          .from(schema.businessLocations)
          .where(inArray(schema.businessLocations.organizationId, orgIds))
      : Promise.resolve([]),
  ]);

  const enrichedProjects = userProjects.map((project) => {
    const pPhases = phases.filter((ph) => ph.projectId === project.id);
    const pAllTasks = tasks.filter(
      (t) => t.projectId === project.id && t.customerVisible,
    );
    const sanitizedTasks = pAllTasks.map(({ internalNotes: _hidden, ...rest }) => rest);
    const progress = calculateProjectProgress(sanitizedTasks);

    return {
      ...project,
      business: businessesList.find((b) => b.id === project.businessId) || null,
      location: locationsList.find((l) => l.id === project.locationId) || null,
      progress,
      phases: pPhases.map((ph) => {
        const phTasks = sanitizedTasks.filter((t) => t.phaseId === ph.id);
        return {
          ...ph,
          progress: calculateProjectProgress(phTasks),
          tasks: phTasks,
          attachments: files
            .filter(
              (f) =>
                f.projectId === project.id &&
                f.phaseId === ph.id &&
                f.customerVisible,
            )
            .map(({ blobUrl: _privateUrl, ...fRest }) => fRest),
        };
      }),
      onboarding: onboardings.find((o) => o.projectId === project.id) || null,
      approvals: approvals.filter((a) => a.projectId === project.id),
      attachments: files
        .filter((f) => f.projectId === project.id && f.customerVisible)
        .map(({ blobUrl: _privateUrl, ...fRest }) => fRest),
      metrics: metrics.filter((m) => m.projectId === project.id),
      tickets: tickets.filter((tk) => tk.projectId === project.id),
      messages: msgs.filter((m) => m.projectId === project.id && !m.isInternalNote),
    };
  });

  return Response.json({
    user: {
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      role: currentUser.role,
      isStaff: isStaffUser(currentUser),
    },
    organizations: orgs,
    projects: enrichedProjects,
    orders: ordersList,
    invoices: invoicesList,
    subscriptions: subsList,
    notifications: notifs,
  });
}
