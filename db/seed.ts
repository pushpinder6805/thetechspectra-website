import { eq } from "drizzle-orm";
import { getDb, schema } from "./index";
import { PACKAGES, PHASE_BLUEPRINTS, SERVICE_PAGES } from "@lib/catalog";
import businessConfig from "@config/business.json";

export async function ensureCatalogSeeded() {
  const db = getDb();

  // 1. Countries
  const countryRows = [
    {
      code: "US",
      name: "United States",
      currency: "USD",
      taxLabel: "Applicable US state/local taxes shown at checkout",
      supportedForDirectCheckout: true,
    },
    {
      code: "CA",
      name: "Canada",
      currency: "CAD",
      taxLabel: "Applicable GST/HST/PST calculated at checkout",
      supportedForDirectCheckout: true,
    },
    {
      code: "OTHER",
      name: "Other Regions",
      currency: "USD",
      taxLabel: "Custom regional quote & tax review",
      supportedForDirectCheckout: false,
    },
  ];

  for (const row of countryRows) {
    await db
      .insert(schema.countries)
      .values(row)
      .onConflictDoUpdate({
        target: schema.countries.code,
        set: {
          name: row.name,
          currency: row.currency,
          taxLabel: row.taxLabel,
          supportedForDirectCheckout: row.supportedForDirectCheckout,
        },
      });
  }

  // 2. Services
  for (const service of Object.values(SERVICE_PAGES)) {
    await db
      .insert(schema.services)
      .values({
        slug: service.slug,
        name: service.h1,
        category: "local-visibility",
        summary: service.metaDescription,
        active: true,
      })
      .onConflictDoUpdate({
        target: schema.services.slug,
        set: {
          name: service.h1,
          summary: service.metaDescription,
          active: true,
        },
      });
  }

  // 3. Packages, Prices & Versioned Workflow Templates
  for (const pkg of PACKAGES) {
    const existing = await db
      .select()
      .from(schema.packages)
      .where(eq(schema.packages.slug, pkg.slug))
      .limit(1);

    let packageId: string;
    if (existing.length > 0) {
      packageId = existing[0].id;
      await db
        .update(schema.packages)
        .set({
          name: pkg.name,
          billingType: pkg.billingType,
          tagline: pkg.tagline,
          summary: pkg.summary,
          targetTurnaround: pkg.targetTurnaround,
          deliverables: pkg.deliverables,
          exclusions: pkg.exclusions,
          includedPhases: pkg.includedPhases,
          active: true,
          updatedAt: new Date(),
        })
        .where(eq(schema.packages.id, packageId));
    } else {
      const [inserted] = await db
        .insert(schema.packages)
        .values({
          slug: pkg.slug,
          name: pkg.name,
          billingType: pkg.billingType,
          version: 1,
          tagline: pkg.tagline,
          summary: pkg.summary,
          targetTurnaround: pkg.targetTurnaround,
          deliverables: pkg.deliverables,
          exclusions: pkg.exclusions,
          includedPhases: pkg.includedPhases,
          active: true,
        })
        .returning({ id: schema.packages.id });
      packageId = inserted.id;
    }

    if (pkg.billingType !== "custom") {
      const interval = pkg.billingType === "recurring" ? "month" : "one_time";
      for (const countryCode of ["US", "CA"] as const) {
        const p = pkg.prices[countryCode];
        await db
          .insert(schema.packagePrices)
          .values({
            packageId,
            countryCode,
            currency: p.currency,
            amountCents: p.amountCents,
            interval,
            active: true,
          })
          .onConflictDoUpdate({
            target: [schema.packagePrices.packageId, schema.packagePrices.countryCode],
            set: {
              currency: p.currency,
              amountCents: p.amountCents,
              interval,
              active: true,
            },
          });
      }
    }

    // Seed workflow templates once per packageSlug
    const existingTpl = await db
      .select()
      .from(schema.workflowTemplates)
      .where(eq(schema.workflowTemplates.packageSlug, pkg.slug))
      .limit(1);

    if (existingTpl.length === 0) {
      const [tpl] = await db
        .insert(schema.workflowTemplates)
        .values({
          packageSlug: pkg.slug,
          version: 1,
          name: `${pkg.name} v1 Delivery Workflow`,
          active: true,
        })
        .returning({ id: schema.workflowTemplates.id });

      const relevantPhases = PHASE_BLUEPRINTS.filter((ph) =>
        pkg.includedPhases.includes(ph.phaseNumber),
      );
      for (let i = 0; i < relevantPhases.length; i += 1) {
        const ph = relevantPhases[i];
        const [phRow] = await db
          .insert(schema.workflowPhaseTemplates)
          .values({
            templateId: tpl.id,
            phaseNumber: ph.phaseNumber,
            name: ph.name,
            targetWindow: ph.targetWindow,
            exitCondition: ph.exitCondition,
            sortOrder: i + 1,
          })
          .returning({ id: schema.workflowPhaseTemplates.id });

        for (let t = 0; t < ph.tasks.length; t += 1) {
          const task = ph.tasks[t];
          await db.insert(schema.workflowTaskTemplates).values({
            phaseTemplateId: phRow.id,
            title: task.title,
            description: task.description,
            taskType: "agency_work",
            weight: task.weight,
            isOptional: Boolean(task.isOptional),
            customerVisible: true,
            dueOffsetDays: task.dueOffsetDays,
            sortOrder: t + 1,
          });
        }
      }
    }
  }

  // Ensure configured admin email is promoted if already registered
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .concat(businessConfig.defaultAdminEmails.map((e) => e.toLowerCase()));

  for (const email of adminEmails) {
    await db
      .update(schema.user)
      .set({
        role: "super_admin",
        staffRoles: [
          "super_admin",
          "sales_manager",
          "account_manager",
          "gbp_specialist",
          "seo_specialist",
          "content_specialist",
          "qa_reviewer",
          "finance_manager",
          "support_agent",
        ],
      })
      .where(eq(schema.user.email, email));
  }
}
