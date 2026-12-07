import { NextRequest } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { generateCode, recordAuditLog } from "@lib/workflows";
import { recommendPackage, type CountryCode } from "@lib/catalog";
import { sendTransactionalEmail, getAgencyNotificationEmail } from "@lib/mailer";
import businessConfig from "@config/business.json";

export const runtime = "nodejs";

const consultationSchema = z.object({
  contactName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().default(""),
  businessName: z.string().trim().min(2).max(160),
  countryCode: z.enum(["US", "CA", "OTHER"]).default("US"),
  businessType: z
    .enum(["storefront", "service_area", "hybrid", "online_only"])
    .default("storefront"),
  currentNeed: z
    .enum([
      "not_listed",
      "poor_visibility",
      "verification_issue",
      "suspended",
      "monthly_management",
    ])
    .default("poor_visibility"),
  locationsCount: z.coerce.number().int().min(1).max(500).default(1),
  websiteUrl: z.string().trim().max(300).optional().default(""),
  mapsUrl: z.string().trim().max(500).optional().default(""),
  timezone: z.string().trim().max(80).default("America/New_York"),
  preferredWindow: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(3000).optional().default(""),
  source: z
    .enum(["consultation", "custom_quote", "eligibility_wizard"])
    .default("consultation"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = consultationSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "Please fill out all required contact and business fields." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const recommendation = recommendPackage({
      country: input.countryCode as CountryCode,
      businessType: input.businessType,
      currentNeed: input.currentNeed,
      locationsCount: input.locationsCount,
    });

    const db = getDb();
    const leadCode = generateCode("LEAD");
    const [lead] = await db
      .insert(schema.leads)
      .values({
        leadCode,
        source: input.source,
        status: "consultation_booked",
        contactName: input.contactName,
        email: input.email.toLowerCase(),
        phone: input.phone || null,
        businessName: input.businessName,
        countryCode: input.countryCode,
        businessType: input.businessType,
        currentNeed: input.currentNeed,
        locationsCount: input.locationsCount,
        websiteUrl: input.websiteUrl || null,
        mapsUrl: input.mapsUrl || null,
        recommendedPackageSlug: recommendation.recommendedPackageSlug,
        notes: input.notes || null,
      })
      .returning();

    const hasCalcom = Boolean(
      process.env.NEXT_PUBLIC_CALCOM_LINK ||
        businessConfig.calcom15MinUrl ||
        businessConfig.calcom30MinUrl ||
        businessConfig.calcomUrl,
    );

    const [appointment] = await db
      .insert(schema.appointments)
      .values({
        leadId: lead.id,
        contactName: input.contactName,
        email: input.email.toLowerCase(),
        timezone: input.timezone,
        preferredWindow: input.preferredWindow || "Next available business slot",
        provider: hasCalcom ? "calcom" : "internal",
        status: "scheduled",
        notes: input.notes || null,
      })
      .returning();

    await recordAuditLog({
      entityType: "appointment",
      entityId: appointment.id,
      action: "consultation_requested",
      metadata: { leadCode, countryCode: input.countryCode },
    });

    await sendTransactionalEmail({
      to: input.email,
      subject: `Consultation request received (${leadCode}) — TheTechSpectra`,
      text: [
        `Hi ${input.contactName},`,
        "",
        `We received your consultation request (${leadCode}) for ${input.businessName}.`,
        `Timezone: ${input.timezone}`,
        `Preferred slot: ${input.preferredWindow || "Next available slot"}`,
        `Preliminary recommendation: ${recommendation.headline}`,
        "",
        "Prefer to lock in a live time right now?",
        `• 15-min Discovery Call: ${businessConfig.calcom15MinUrl || "https://cal.com/thetechspectra/15min"}`,
        `• 30-min Strategy Consultation: ${businessConfig.calcom30MinUrl || "https://cal.com/thetechspectra/30min"}`,
        "",
        "Our specialist will confirm your Google Meet calendar invitation shortly.",
      ].join("\n"),
    });

    await sendTransactionalEmail({
      to: getAgencyNotificationEmail(),
      subject: `[Consultation Request] ${leadCode} • ${input.businessName} (${input.countryCode})`,
      text: [
        `Lead: ${leadCode}`,
        `Contact: ${input.contactName} (${input.email}, ${input.phone || "no phone"})`,
        `Business: ${input.businessName} (${input.businessType}, ${input.locationsCount} locations)`,
        `Need: ${input.currentNeed}`,
        `Timezone / Slot: ${input.timezone} — ${input.preferredWindow || "Flexible"}`,
        `Notes: ${input.notes || "None"}`,
      ].join("\n"),
    });

    return Response.json({
      leadCode,
      appointmentId: appointment.id,
      recommendation,
      message: "Consultation request received. Check your email for confirmation.",
    });
  } catch (error) {
    console.error("Consultation booking error:", error);
    return Response.json(
      { error: "Unable to submit consultation request right now." },
      { status: 500 },
    );
  }
}
