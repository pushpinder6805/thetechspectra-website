import crypto from "crypto";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { getServerSession, hasStaffRole } from "@lib/auth";
import { generateCode, recordAuditLog } from "@lib/workflows";
import { sendTransactionalEmail } from "@lib/mailer";
import { formatCents } from "@lib/catalog";
import businessConfig from "@config/business.json";

export const runtime = "nodejs";

const leadActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_lead"),
    status: z.enum([
      "new",
      "qualified",
      "consultation_booked",
      "proposal_sent",
      "won",
      "lost",
    ]),
    notes: z.string().trim().max(3000).optional(),
  }),
  z.object({
    action: z.literal("send_proposal"),
    packageSlug: z.enum([
      "business-launch",
      "business-optimize",
      "business-growth",
      "enterprise",
    ]),
    countryCode: z.enum(["US", "CA", "OTHER"]).default("US"),
    currency: z.enum(["USD", "CAD"]).default("USD"),
    amountCents: z.coerce.number().int().min(100),
    billingType: z.enum(["one_time", "recurring"]).default("one_time"),
    scopeSummary: z.string().trim().min(10).max(3000),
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
  if (!hasStaffRole(sessionData.user, ["sales_manager", "account_manager", "super_admin"])) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const [lead] = await db
    .select()
    .from(schema.leads)
    .where(eq(schema.leads.id, params.id))
    .limit(1);

  if (!lead) {
    return Response.json({ error: "Lead not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = leadActionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid lead action." }, { status: 400 });
  }

  if (parsed.data.action === "update_lead") {
    const [updated] = await db
      .update(schema.leads)
      .set({
        status: parsed.data.status,
        notes: parsed.data.notes !== undefined ? parsed.data.notes : lead.notes,
        updatedAt: new Date(),
      })
      .where(eq(schema.leads.id, lead.id))
      .returning();

    await recordAuditLog({
      actorUserId: sessionData.user.id,
      entityType: "lead",
      entityId: lead.id,
      action: "lead_updated",
      metadata: { status: parsed.data.status },
    });

    return Response.json({ lead: updated });
  }

  const proposalCode = generateCode("PROP");
  const checkoutToken = crypto.randomBytes(16).toString("hex");

  const [proposal] = await db
    .insert(schema.proposals)
    .values({
      proposalCode,
      leadId: lead.id,
      packageSlug: parsed.data.packageSlug,
      countryCode: parsed.data.countryCode,
      currency: parsed.data.currency,
      amountCents: parsed.data.amountCents,
      billingType: parsed.data.billingType,
      scopeSummary: parsed.data.scopeSummary,
      status: "sent",
      checkoutToken,
      createdByUserId: sessionData.user.id,
    })
    .returning();

  await db
    .update(schema.leads)
    .set({ status: "proposal_sent", updatedAt: new Date() })
    .where(eq(schema.leads.id, lead.id));

  const targetPkg =
    parsed.data.packageSlug === "enterprise"
      ? "business-optimize"
      : parsed.data.packageSlug;
  const checkoutLink = `${businessConfig.siteUrl}/checkout?package=${targetPkg}&country=${parsed.data.countryCode === "CA" ? "CA" : "US"}&proposal=${proposalCode}`;

  await sendTransactionalEmail({
    to: lead.email,
    subject: `Proposal ${proposalCode} for ${lead.businessName} — TheTechSpectra`,
    text: [
      `Hi ${lead.contactName},`,
      "",
      `Here is your scoped proposal (${proposalCode}) for ${lead.businessName}:`,
      `Price: ${formatCents(parsed.data.amountCents, parsed.data.currency)} (${parsed.data.billingType === "recurring" ? "monthly" : "one-time"})`,
      "",
      parsed.data.scopeSummary,
      "",
      `Proceed to checkout: ${checkoutLink}`,
    ].join("\n"),
  });

  await recordAuditLog({
    actorUserId: sessionData.user.id,
    entityType: "proposal",
    entityId: proposal.id,
    action: "proposal_sent",
    metadata: { proposalCode, leadCode: lead.leadCode },
  });

  return Response.json({ proposal, checkoutLink }, { status: 201 });
}
