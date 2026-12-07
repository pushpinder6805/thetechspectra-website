import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { getServerSession, isStaffUser } from "@lib/auth";
import { recordAuditLog } from "@lib/workflows";
import { sendTransactionalEmail } from "@lib/mailer";
import businessConfig from "@config/business.json";

export const runtime = "nodejs";

const adminProjectActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_project_status"),
    status: z.enum([
      "onboarding_pending",
      "under_review",
      "in_progress",
      "awaiting_customer",
      "awaiting_google",
      "blocked",
      "qa",
      "ready_for_approval",
      "completed",
      "on_hold",
      "cancelled",
    ]),
    externalDependencyNote: z.string().trim().max(1000).optional(),
    lastCustomerUpdate: z.string().trim().max(1000).optional(),
  }),
  z.object({
    action: z.literal("update_phase"),
    phaseId: z.string().uuid(),
    status: z.enum([
      "pending",
      "in_progress",
      "awaiting_customer",
      "awaiting_google",
      "completed",
      "skipped",
    ]),
    summaryNote: z.string().trim().max(1000).optional(),
  }),
  z.object({
    action: z.literal("create_task"),
    phaseId: z.string().uuid(),
    title: z.string().trim().min(2).max(200),
    description: z.string().trim().max(2000).optional().default(""),
    taskType: z
      .enum(["agency_work", "client_request", "document_request", "approval"])
      .default("agency_work"),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    weight: z.coerce.number().int().min(1).max(100).default(10),
    isOptional: z.boolean().default(false),
    customerVisible: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("update_task"),
    taskId: z.string().uuid(),
    status: z
      .enum([
        "pending",
        "in_progress",
        "awaiting_customer",
        "awaiting_google",
        "blocked",
        "review",
        "complete",
        "skipped",
      ])
      .optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    evidenceSummary: z.string().trim().max(1000).optional(),
    internalNotes: z.string().trim().max(2000).optional(),
    customerVisible: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("request_onboarding_details"),
    missingDetailsNote: z.string().trim().min(3).max(2000),
  }),
  z.object({
    action: z.literal("approve_onboarding"),
  }),
  z.object({
    action: z.literal("create_approval"),
    phaseId: z.string().uuid().optional(),
    title: z.string().trim().min(3).max(200),
    approvalType: z
      .enum([
        "description",
        "categories",
        "media",
        "seo_changes",
        "final_delivery",
        "document_request",
        "general",
      ])
      .default("general"),
    proposedContent: z.string().trim().min(3).max(5000),
  }),
  z.object({
    action: z.literal("add_manual_metric"),
    phaseId: z.string().uuid().optional(),
    snapshotLabel: z.string().trim().min(2).max(120),
    metricDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
    profileViews: z.coerce.number().int().min(0).nullable().optional(),
    callClicks: z.coerce.number().int().min(0).nullable().optional(),
    websiteClicks: z.coerce.number().int().min(0).nullable().optional(),
    directionRequests: z.coerce.number().int().min(0).nullable().optional(),
    trackedKeywordsCount: z.coerce.number().int().min(0).nullable().optional(),
    avgLocalPackRank: z.string().trim().max(40).optional(),
    notes: z.string().trim().max(2000).optional(),
  }),
  z.object({
    action: z.literal("update_ticket"),
    ticketId: z.string().uuid(),
    status: z.enum(["open", "in_progress", "awaiting_customer", "resolved", "closed"]),
  }),
]);

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const sessionData = await getServerSession();
  if (!sessionData) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isStaffUser(sessionData.user)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, params.id))
    .limit(1);

  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = adminProjectActionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid admin project action." }, { status: 400 });
  }

  const payload = parsed.data;
  const [org] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, project.organizationId))
    .limit(1);

  switch (payload.action) {
    case "update_project_status": {
      const [updated] = await db
        .update(schema.projects)
        .set({
          status: payload.status,
          externalDependencyNote:
            payload.externalDependencyNote !== undefined
              ? payload.externalDependencyNote
              : project.externalDependencyNote,
          lastCustomerUpdate:
            payload.lastCustomerUpdate !== undefined
              ? payload.lastCustomerUpdate
              : project.lastCustomerUpdate,
          updatedAt: new Date(),
        })
        .where(eq(schema.projects.id, project.id))
        .returning();

      await recordAuditLog({
        actorUserId: sessionData.user.id,
        organizationId: project.organizationId,
        projectId: project.id,
        entityType: "project",
        entityId: project.id,
        action: "project_status_updated",
        metadata: { status: payload.status },
      });

      return Response.json({ project: updated });
    }

    case "update_phase": {
      const [updated] = await db
        .update(schema.projectPhases)
        .set({
          status: payload.status,
          summaryNote: payload.summaryNote,
          startedAt: payload.status === "in_progress" ? new Date() : undefined,
          completedAt: payload.status === "completed" ? new Date() : null,
        })
        .where(
          and(
            eq(schema.projectPhases.id, payload.phaseId),
            eq(schema.projectPhases.projectId, project.id),
          ),
        )
        .returning();

      await recordAuditLog({
        actorUserId: sessionData.user.id,
        organizationId: project.organizationId,
        projectId: project.id,
        entityType: "project_phase",
        entityId: payload.phaseId,
        action: "phase_updated",
        metadata: { status: payload.status },
      });

      return Response.json({ phase: updated });
    }

    case "create_task": {
      const [task] = await db
        .insert(schema.projectTasks)
        .values({
          projectId: project.id,
          phaseId: payload.phaseId,
          createdByUserId: sessionData.user.id,
          createdByRole: "staff",
          title: payload.title,
          description: payload.description,
          taskType: payload.taskType,
          status: "pending",
          priority: payload.priority,
          weight: payload.weight,
          isOptional: payload.isOptional,
          customerVisible: payload.customerVisible,
        })
        .returning();

      await recordAuditLog({
        actorUserId: sessionData.user.id,
        organizationId: project.organizationId,
        projectId: project.id,
        entityType: "project_task",
        entityId: task.id,
        action: "staff_task_created",
        metadata: { title: task.title },
      });

      return Response.json({ task }, { status: 201 });
    }

    case "update_task": {
      const [updated] = await db
        .update(schema.projectTasks)
        .set({
          status: payload.status,
          priority: payload.priority,
          evidenceSummary: payload.evidenceSummary,
          internalNotes: payload.internalNotes,
          customerVisible: payload.customerVisible,
          completedAt: payload.status === "complete" ? new Date() : undefined,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(schema.projectTasks.id, payload.taskId),
            eq(schema.projectTasks.projectId, project.id),
          ),
        )
        .returning();

      if (payload.status === "complete" && updated?.customerVisible) {
        await db
          .update(schema.projects)
          .set({
            lastCustomerUpdate: `Completed: ${updated.title}`,
            updatedAt: new Date(),
          })
          .where(eq(schema.projects.id, project.id));
      }

      await recordAuditLog({
        actorUserId: sessionData.user.id,
        organizationId: project.organizationId,
        projectId: project.id,
        entityType: "project_task",
        entityId: payload.taskId,
        action: "staff_task_updated",
        metadata: { status: payload.status },
      });

      return Response.json({ task: updated });
    }

    case "request_onboarding_details": {
      const [updated] = await db
        .update(schema.onboardingSubmissions)
        .set({
          status: "changes_requested",
          missingDetailsNote: payload.missingDetailsNote,
          updatedAt: new Date(),
        })
        .where(eq(schema.onboardingSubmissions.projectId, project.id))
        .returning();

      await db
        .update(schema.projects)
        .set({
          status: "awaiting_customer",
          lastCustomerUpdate: `Action required on onboarding: ${payload.missingDetailsNote}`,
          updatedAt: new Date(),
        })
        .where(eq(schema.projects.id, project.id));

      if (org?.billingEmail) {
        await sendTransactionalEmail({
          to: org.billingEmail,
          subject: `Action needed on onboarding (${project.projectCode})`,
          text: `Your specialist requested missing details on Phase 1 onboarding without resetting your form:\n\n${payload.missingDetailsNote}\n\nOpen your portal: ${businessConfig.siteUrl}/dashboard?project=${project.id}&tab=onboarding`,
        });
      }

      return Response.json({ onboarding: updated });
    }

    case "approve_onboarding": {
      const [updated] = await db
        .update(schema.onboardingSubmissions)
        .set({
          status: "approved",
          missingDetailsNote: null,
          updatedAt: new Date(),
        })
        .where(eq(schema.onboardingSubmissions.projectId, project.id))
        .returning();

      await db
        .update(schema.projects)
        .set({
          status: "in_progress",
          lastCustomerUpdate: "Phase 1 onboarding approved; execution underway.",
          updatedAt: new Date(),
        })
        .where(eq(schema.projects.id, project.id));

      return Response.json({ onboarding: updated });
    }

    case "create_approval": {
      const [approval] = await db
        .insert(schema.customerApprovals)
        .values({
          projectId: project.id,
          phaseId: payload.phaseId || null,
          title: payload.title,
          approvalType: payload.approvalType,
          proposedContent: payload.proposedContent,
          status: "pending",
        })
        .returning();

      await db
        .update(schema.projects)
        .set({
          status: "awaiting_customer",
          lastCustomerUpdate: `Approval requested: ${payload.title}`,
          updatedAt: new Date(),
        })
        .where(eq(schema.projects.id, project.id));

      if (org?.billingEmail) {
        await sendTransactionalEmail({
          to: org.billingEmail,
          subject: `Approval needed (${project.projectCode}): ${payload.title}`,
          text: `Please review and approve "${payload.title}" in your client portal:\n\n${payload.proposedContent}\n\nPortal link: ${businessConfig.siteUrl}/dashboard?project=${project.id}&tab=approvals`,
        });
      }

      return Response.json({ approval }, { status: 201 });
    }

    case "add_manual_metric": {
      const [metric] = await db
        .insert(schema.manualMetrics)
        .values({
          projectId: project.id,
          phaseId: payload.phaseId || null,
          snapshotLabel: payload.snapshotLabel,
          metricDate: payload.metricDate,
          profileViews: payload.profileViews ?? null,
          callClicks: payload.callClicks ?? null,
          websiteClicks: payload.websiteClicks ?? null,
          directionRequests: payload.directionRequests ?? null,
          trackedKeywordsCount: payload.trackedKeywordsCount ?? null,
          avgLocalPackRank: payload.avgLocalPackRank || null,
          notes: payload.notes || null,
          createdByUserId: sessionData.user.id,
        })
        .returning();

      await recordAuditLog({
        actorUserId: sessionData.user.id,
        organizationId: project.organizationId,
        projectId: project.id,
        entityType: "manual_metric",
        entityId: metric.id,
        action: "manual_metric_recorded",
        metadata: { snapshotLabel: metric.snapshotLabel, metricDate: metric.metricDate },
      });

      return Response.json({ metric }, { status: 201 });
    }

    case "update_ticket": {
      const [ticket] = await db
        .update(schema.supportTickets)
        .set({ status: payload.status, updatedAt: new Date() })
        .where(
          and(
            eq(schema.supportTickets.id, payload.ticketId),
            eq(schema.supportTickets.projectId, project.id),
          ),
        )
        .returning();

      return Response.json({ ticket });
    }
  }
}
