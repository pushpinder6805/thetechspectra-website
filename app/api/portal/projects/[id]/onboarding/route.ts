import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { getServerSession } from "@lib/auth";
import { canAccessProject, recordAuditLog } from "@lib/workflows";
import { sendTransactionalEmail, getAgencyNotificationEmail } from "@lib/mailer";

export const runtime = "nodejs";

const onboardingPayloadSchema = z.object({
  currentStep: z.number().int().min(1).max(6),
  submit: z.boolean().optional().default(false),
  data: z.record(z.string(), z.unknown()),
});

const FORBIDDEN_CREDENTIAL_KEY = /(password|otp|recovery_?code|verification_?pin|secret_?key)/i;

export async function PATCH(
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
  const parsed = onboardingPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid onboarding payload." }, { status: 400 });
  }

  // Enforce PDF Page 10 security rule: never collect Google passwords, OTPs, or recovery codes
  for (const [key, value] of Object.entries(parsed.data.data)) {
    if (FORBIDDEN_CREDENTIAL_KEY.test(key) && String(value || "").trim()) {
      return Response.json(
        {
          error:
            "For your security, never submit Google passwords, OTPs, or recovery codes. Use delegated Manager access instead.",
        },
        { status: 400 },
      );
    }
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(schema.onboardingSubmissions)
    .where(eq(schema.onboardingSubmissions.projectId, access.project.id))
    .limit(1);

  const nextStatus = parsed.data.submit ? "submitted" : "draft";
  const nextVersion = existing ? existing.version + (parsed.data.submit ? 1 : 0) : 1;

  let saved;
  if (existing) {
    [saved] = await db
      .update(schema.onboardingSubmissions)
      .set({
        currentStep: parsed.data.currentStep,
        status: nextStatus,
        version: nextVersion,
        data: parsed.data.data,
        submittedAt: parsed.data.submit ? new Date() : existing.submittedAt,
        updatedAt: new Date(),
      })
      .where(eq(schema.onboardingSubmissions.id, existing.id))
      .returning();
  } else {
    [saved] = await db
      .insert(schema.onboardingSubmissions)
      .values({
        projectId: access.project.id,
        organizationId: access.project.organizationId,
        currentStep: parsed.data.currentStep,
        status: nextStatus,
        version: 1,
        data: parsed.data.data,
        submittedAt: parsed.data.submit ? new Date() : null,
      })
      .returning();
  }

  if (parsed.data.submit) {
    await db
      .update(schema.projects)
      .set({
        status:
          access.project.status === "onboarding_pending" ||
          access.project.status === "awaiting_customer"
            ? "under_review"
            : access.project.status,
        lastCustomerUpdate: "Phase 1 onboarding submitted for specialist review.",
        updatedAt: new Date(),
      })
      .where(eq(schema.projects.id, access.project.id));

    await sendTransactionalEmail({
      to: getAgencyNotificationEmail(),
      subject: `[Onboarding Submitted] ${access.project.projectCode} • v${nextVersion}`,
      text: `${sessionData.user.name} (${sessionData.user.email}) submitted Phase 1 onboarding (version ${nextVersion}) for ${access.project.projectCode}.`,
    });
  }

  await recordAuditLog({
    actorUserId: sessionData.user.id,
    organizationId: access.project.organizationId,
    projectId: access.project.id,
    entityType: "onboarding_submission",
    entityId: saved.id,
    action: parsed.data.submit ? "onboarding_submitted" : "onboarding_draft_saved",
    metadata: { version: nextVersion, step: parsed.data.currentStep },
  });

  return Response.json({ onboarding: saved });
}
