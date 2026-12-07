import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { getServerSession, isStaffUser } from "@lib/auth";
import { canAccessProject, generateCode, recordAuditLog } from "@lib/workflows";
import { sendTransactionalEmail, getAgencyNotificationEmail } from "@lib/mailer";

export const runtime = "nodejs";

const ticketOrReplySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_ticket"),
    category: z
      .enum([
        "general",
        "complaint",
        "document_request",
        "billing",
        "access_help",
        "revision",
      ])
      .default("general"),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    subject: z.string().trim().min(3).max(200),
    description: z.string().trim().min(5).max(4000),
  }),
  z.object({
    action: z.literal("reply"),
    ticketId: z.string().uuid().optional(),
    body: z.string().trim().min(1).max(4000),
    isInternalNote: z.boolean().optional().default(false),
  }),
]);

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
  const parsed = ticketOrReplySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid ticket or message details." }, { status: 400 });
  }

  const db = getDb();
  const staff = isStaffUser(sessionData.user);

  if (parsed.data.action === "create_ticket") {
    const ticketCode = generateCode("SUP");
    const [ticket] = await db
      .insert(schema.supportTickets)
      .values({
        ticketCode,
        projectId: access.project.id,
        organizationId: access.project.organizationId,
        createdByUserId: sessionData.user.id,
        category: parsed.data.category,
        priority: parsed.data.priority,
        status: "open",
        subject: parsed.data.subject,
        description: parsed.data.description,
      })
      .returning();

    await db.insert(schema.messages).values({
      projectId: access.project.id,
      ticketId: ticket.id,
      senderUserId: sessionData.user.id,
      senderName: sessionData.user.name,
      senderRole: staff ? "staff" : "customer",
      isInternalNote: false,
      body: parsed.data.description,
    });

    await recordAuditLog({
      actorUserId: sessionData.user.id,
      organizationId: access.project.organizationId,
      projectId: access.project.id,
      entityType: "support_ticket",
      entityId: ticket.id,
      action: "ticket_created",
      metadata: { ticketCode, category: ticket.category, priority: ticket.priority },
    });

    if (!staff) {
      await sendTransactionalEmail({
        to: getAgencyNotificationEmail(),
        subject: `[${ticket.category.toUpperCase()} ${ticketCode}] ${access.project.projectCode} • ${ticket.subject}`,
        text: `${sessionData.user.name} (${sessionData.user.email}) opened ${ticketCode}:\n\n${ticket.description}`,
      });
    }

    return Response.json({ ticket }, { status: 201 });
  }

  if (parsed.data.ticketId) {
    const [tk] = await db
      .select()
      .from(schema.supportTickets)
      .where(
        and(
          eq(schema.supportTickets.id, parsed.data.ticketId),
          eq(schema.supportTickets.projectId, access.project.id),
        ),
      )
      .limit(1);
    if (!tk) {
      return Response.json({ error: "Ticket not found." }, { status: 404 });
    }
  }

  const isInternal = staff ? Boolean(parsed.data.isInternalNote) : false;

  const [message] = await db
    .insert(schema.messages)
    .values({
      projectId: access.project.id,
      ticketId: parsed.data.ticketId || null,
      senderUserId: sessionData.user.id,
      senderName: sessionData.user.name,
      senderRole: staff ? "staff" : "customer",
      isInternalNote: isInternal,
      body: parsed.data.body,
    })
    .returning();

  if (parsed.data.ticketId && !isInternal) {
    await db
      .update(schema.supportTickets)
      .set({
        status: staff ? "awaiting_customer" : "in_progress",
        updatedAt: new Date(),
      })
      .where(eq(schema.supportTickets.id, parsed.data.ticketId));
  }

  return Response.json({ message }, { status: 201 });
}
