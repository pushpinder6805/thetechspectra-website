import { NextRequest } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@db/index";
import { generateCode, recordAuditLog } from "@lib/workflows";
import { recommendPackage, type CountryCode } from "@lib/catalog";
import { sendTransactionalEmail, getAgencyNotificationEmail } from "@lib/mailer";

export const runtime = "nodejs";

const auditSchema = z.object({
  contactName: z.string().trim().min(1).max(120).optional().default("Business Owner"),
  email: z.string().trim().email().max(254),
  businessName: z.string().trim().min(2).max(160),
  cityServiceArea: z.string().trim().min(2).max(160),
  countryCode: z.enum(["US", "CA", "OTHER"]).default("US"),
  businessType: z
    .enum(["storefront", "service_area", "hybrid", "online_only"])
    .default("storefront"),
  websiteUrl: z.string().trim().max(300).optional().default(""),
  mapsUrl: z.string().trim().max(500).optional().default(""),
  attribution: z.record(z.string(), z.unknown()).optional(),
});

function isSafePublicHttpUrl(raw: string): URL | null {
  if (!raw) return null;
  let candidate = raw.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.startsWith("169.254.")
    ) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

async function inspectPublicWebsite(rawUrl: string) {
  const parsed = isSafePublicHttpUrl(rawUrl);
  if (!parsed) {
    return {
      checked: false,
      reason: rawUrl ? "Invalid or non-public website URL" : "No website URL provided",
      websiteScore: null as number | null,
      checks: [] as Array<{ label: string; status: "pass" | "warn" | "unavailable"; detail: string }>,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(parsed.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "TheTechSpectra-LocalAudit/1.0 (+https://www.thetechspectra.com)",
      },
    });
    clearTimeout(timer);

    const html = (await res.text()).slice(0, 200_000);
    const isHttps = res.url.startsWith("https://");
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const titleText = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : "";
    const metaDescMatch =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const metaDesc = metaDescMatch ? metaDescMatch[1].trim() : "";
    const hasH1 = /<h1[\s>]/i.test(html);
    const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
    const hasLocalSchema =
      /application\/ld\+json/i.test(html) &&
      /(LocalBusiness|Plumber|HVACBusiness|Electrician|RoofingContractor|AutoRepair|Dentist|MedicalClinic|Restaurant|LegalService|RealEstateAgent|ProfessionalService)/i.test(
        html,
      );
    const hasPhone =
      /tel:|(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/.test(html);

    const checks: Array<{ label: string; status: "pass" | "warn" | "unavailable"; detail: string }> = [
      {
        label: "HTTPS & availability",
        status: res.ok && isHttps ? "pass" : "warn",
        detail: res.ok
          ? `${isHttps ? "HTTPS active" : "Non-HTTPS"} (HTTP ${res.status})`
          : `Returned HTTP ${res.status}`,
      },
      {
        label: "Title tag",
        status: titleText.length >= 15 && titleText.length <= 75 ? "pass" : "warn",
        detail: titleText
          ? `Found (${titleText.length} chars)`
          : "Missing <title> tag",
      },
      {
        label: "Meta description",
        status: metaDesc.length >= 50 ? "pass" : "warn",
        detail: metaDesc
          ? `Found (${metaDesc.length} chars)`
          : "Missing or very short meta description",
      },
      {
        label: "Primary H1 & mobile viewport",
        status: hasH1 && hasViewport ? "pass" : "warn",
        detail: `${hasH1 ? "H1 present" : "Missing H1"} • ${hasViewport ? "Viewport present" : "Missing viewport"}`,
      },
      {
        label: "LocalBusiness structured schema",
        status: hasLocalSchema ? "pass" : "warn",
        detail: hasLocalSchema
          ? "LocalBusiness JSON-LD detected"
          : "No LocalBusiness JSON-LD schema detected",
      },
      {
        label: "Visible phone / NAP cue",
        status: hasPhone ? "pass" : "warn",
        detail: hasPhone
          ? "Phone link/pattern detected on page"
          : "No clear phone number pattern detected in homepage HTML",
      },
    ];

    const passCount = checks.filter((c) => c.status === "pass").length;
    const websiteScore = Math.round((passCount / checks.length) * 100);

    return {
      checked: true,
      finalUrl: res.url,
      websiteScore,
      checks,
    };
  } catch {
    return {
      checked: false,
      reason: "Website could not be fetched within timeout during preliminary check",
      websiteScore: null as number | null,
      checks: [
        {
          label: "Website reachability",
          status: "unavailable" as const,
          detail: "Timed out or blocked automated check — scheduled for manual specialist review.",
        },
      ],
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = auditSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "Please check your business name, city, and email address." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const websiteAudit = await inspectPublicWebsite(input.websiteUrl);
    const hasMapsUrl = Boolean(input.mapsUrl && isSafePublicHttpUrl(input.mapsUrl));

    const recommendation = recommendPackage({
      country: input.countryCode as CountryCode,
      businessType: input.businessType,
      currentNeed: hasMapsUrl ? "poor_visibility" : "not_listed",
      locationsCount: 1,
    });

    const dimensions = [
      {
        dimension: "Business information",
        score: input.businessName && input.cityServiceArea ? 85 : 50,
        status: "available",
        note: "Submitted name, location/service area, and operating model checked.",
      },
      {
        dimension: "Website optimization",
        score: websiteAudit.websiteScore,
        status: websiteAudit.websiteScore !== null ? "available" : "unavailable",
        note:
          websiteAudit.websiteScore !== null
            ? "Measured from live HTML title, meta, H1, HTTPS, viewport, phone, and schema checks."
            : websiteAudit.reason || "No verifiable website URL submitted.",
      },
      {
        dimension: "Review performance",
        score: null,
        status: "unavailable",
        note: "Unavailable without manual Google Maps inspection (reviewed by our specialist).",
      },
      {
        dimension: "Public profile completeness",
        score: hasMapsUrl ? null : null,
        status: "unavailable",
        note: hasMapsUrl
          ? "Maps URL captured — categories, services, hours, and photo completeness are verified manually."
          : "No Maps URL provided — specialist will check for existing or duplicate listings.",
      },
      {
        dimension: "Local visibility",
        score: null,
        status: "unavailable",
        note: "Unavailable in instant lookup; baseline visibility snapshot is produced during Phase 2/4.",
      },
    ];

    const numericScores = dimensions
      .map((d) => d.score)
      .filter((s): s is number => typeof s === "number");
    const preliminaryScore =
      numericScores.length > 0
        ? Math.round(numericScores.reduce((a, b) => a + b, 0) / numericScores.length)
        : null;

    const db = getDb();
    const leadCode = generateCode("LEAD");
    const [lead] = await db
      .insert(schema.leads)
      .values({
        leadCode,
        source: "free_audit",
        status: "new",
        contactName: input.contactName,
        email: input.email.toLowerCase(),
        businessName: input.businessName,
        countryCode: input.countryCode,
        businessType: input.businessType,
        currentNeed: hasMapsUrl ? "poor_visibility" : "not_listed",
        locationsCount: 1,
        websiteUrl: input.websiteUrl || null,
        mapsUrl: input.mapsUrl || null,
        cityServiceArea: input.cityServiceArea,
        recommendedPackageSlug: recommendation.recommendedPackageSlug,
        auditScore: preliminaryScore,
        auditResult: {
          preliminaryScore,
          dimensions,
          websiteChecks: websiteAudit.checks,
          recommendation,
        },
        attribution: input.attribution || {},
      })
      .returning();

    await recordAuditLog({
      entityType: "lead",
      entityId: lead.id,
      action: "free_audit_submitted",
      metadata: { leadCode, preliminaryScore },
    });

    await sendTransactionalEmail({
      to: input.email,
      subject: `Your preliminary local visibility audit (${leadCode}) — ${input.businessName}`,
      text: [
        `Hi ${input.contactName},`,
        "",
        `We received your preliminary audit request (${leadCode}) for ${input.businessName} (${input.cityServiceArea}).`,
        preliminaryScore !== null
          ? `Preliminary website & readiness score (across available signals): ${preliminaryScore}/100.`
          : "Preliminary score: Pending manual website & Google Business Profile review.",
        `Recommended next step: ${recommendation.headline}`,
        "",
        "Note: Unknown Google Business Profile fields are marked unavailable rather than zero until a specialist reviews your listing manually.",
        "Book a consultation or start directly at https://www.thetechspectra.com/pricing",
      ].join("\n"),
    });

    await sendTransactionalEmail({
      to: getAgencyNotificationEmail(),
      subject: `[Free Audit Lead] ${leadCode} • ${input.businessName} (${input.countryCode})`,
      text: `Business: ${input.businessName}\nCity/Area: ${input.cityServiceArea}\nEmail: ${input.email}\nWebsite: ${input.websiteUrl || "N/A"}\nMaps URL: ${input.mapsUrl || "N/A"}\nRecommended: ${recommendation.recommendedPackageSlug}`,
    });

    return Response.json({
      leadCode,
      preliminaryScore,
      dimensions,
      websiteChecks: websiteAudit.checks,
      recommendation,
      disclaimer:
        "Illustrative preliminary assessment, not an official Google score. Fields requiring manual Google Business Profile inspection are labeled unavailable rather than zero.",
    });
  } catch (error) {
    console.error("Free audit error:", error);
    return Response.json(
      { error: "Unable to complete preliminary audit right now. Please try again." },
      { status: 500 },
    );
  }
}
