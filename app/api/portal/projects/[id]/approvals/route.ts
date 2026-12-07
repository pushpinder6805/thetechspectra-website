import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { getServerSession } from "@lib/auth";
import { canAccessProject, recordAuditLog } from "@lib/workflows";
import { sendTransactionalEmail, getAgencyNotificationEmail } from "@lib/mailer";

export const runtime = "nodejs";

const approvalActionSchema = z.object({
  approvalId: z.string().uuid(),
  status: z.enum(["approved", "changes_requested"]),
  customerComment: z.string().trim().max(2000).optional().default(""),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const sessionData = await getServerSession();
  if (!sessionData) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const access = await canAccessProject(sessionData.user, params.id);
  if (!access.allowed || !access.project) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = approvalActionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid approval payload." }, { status: 400 });
  }

  const db = getDb();
  const [approval] = await db
    .select()
    .from(schema.customerApprovals)
    .where(
      and(
        eq(schema.customerApprovals.id, parsed.data.approvalId),
        eq(schema.customerApprovals.projectId, access.project.id),
      ),
    )
    .limit(1);

  if (!approval) {
    return Response.json({ error: "Approval item not found." }, { status: 404 });
  }

  const [updated] = await db
    .update(schema.customerApprovals)
    .set({
      status: parsed.data.status,
      customerComment: parsed.data.customerComment || null,
      respondedByUserId: sessionData.user.id,
      respondedAt: new Date(),
    })
    .where(eq(schema.customerApprovals.id, approval.id))
    .returning();

  await recordAuditLog({
    actorUserId: sessionData.user.id,
    organizationId: access.project.organizationId,
    projectId: access.project.id,
    entityType: "customer_approval",
    entityId: approval.id,
    action: `approval_${parsed.data.status}`,
    metadata: { title: approval.title },
  });

  await sendTransactionalEmail({
    to: getAgencyNotificationEmail(),
    subject: `[Client Approval: ${parsed.data.status}] ${access.project.projectCode} • ${approval.title}`,
    text: `${sessionData.user.name} responded "${parsed.data.status}" to "${approval.title}" on ${access.project.projectCode}.\nComment: ${parsed.data.customerComment || "None"}`,
  });

  return Response.json({ approval: updated });
}
