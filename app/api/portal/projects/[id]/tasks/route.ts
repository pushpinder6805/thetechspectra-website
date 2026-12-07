import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { getServerSession } from "@lib/auth";
import { canAccessProject, recordAuditLog } from "@lib/workflows";
import { sendTransactionalEmail, getAgencyNotificationEmail } from "@lib/mailer";

export const runtime = "nodejs";

const createTaskSchema = z.object({
  phaseId: z.string().uuid(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).optional().default(""),
  taskType: z.enum(["client_request", "document_request"]).default("client_request"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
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
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid task request fields." }, { status: 400 });
  }

  const db = getDb();
  const [phase] = await db
    .select()
    .from(schema.projectPhases)
    .where(
      and(
        eq(schema.projectPhases.id, parsed.data.phaseId),
        eq(schema.projectPhases.projectId, access.project.id),
      ),
    )
    .limit(1);

  if (!phase) {
    return Response.json({ error: "Phase not found for this project." }, { status: 404 });
  }

  const [task] = await db
    .insert(schema.projectTasks)
    .values({
      projectId: access.project.id,
      phaseId: phase.id,
      createdByUserId: sessionData.user.id,
      createdByRole: "customer",
      title: parsed.data.title,
      description: parsed.data.description,
      taskType: parsed.data.taskType,
      status: "pending",
      priority: parsed.data.priority,
      weight: 5,
      isOptional: true,
      customerVisible: true,
    })
    .returning();

  await recordAuditLog({
    actorUserId: sessionData.user.id,
    organizationId: access.project.organizationId,
    projectId: access.project.id,
    entityType: "project_task",
    entityId: task.id,
    action: "customer_task_added",
    metadata: { title: task.title, taskType: task.taskType, phase: phase.name },
  });

  await sendTransactionalEmail({
    to: getAgencyNotificationEmail(),
    subject: `[Client Task Request] ${access.project.projectCode} • ${task.title}`,
    text: `${sessionData.user.name} (${sessionData.user.email}) added a ${task.taskType} in ${phase.name} on ${access.project.projectCode}:\n\n${task.title}\n${task.description || ""}`,
  });

  return Response.json({ task }, { status: 201 });
}
