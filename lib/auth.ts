import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb, schema } from "@db/index";
import businessConfig from "@config/business.json";

export const STAFF_ROLES = [
  "super_admin",
  "sales_manager",
  "account_manager",
  "gbp_specialist",
  "seo_specialist",
  "content_specialist",
  "qa_reviewer",
  "finance_manager",
  "support_agent",
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export function isStaffUser(u?: { role?: string | null; staffRoles?: string[] | null } | null): boolean {
  if (!u) return false;
  if (u.role && STAFF_ROLES.includes(u.role as StaffRole)) return true;
  if (Array.isArray(u.staffRoles) && u.staffRoles.length > 0) return true;
  return false;
}

export function hasStaffRole(
  u: { role?: string | null; staffRoles?: string[] | null } | null | undefined,
  allowed: StaffRole[],
): boolean {
  if (!u) return false;
  if (u.role === "super_admin" || u.staffRoles?.includes("super_admin")) return true;
  if (u.role && allowed.includes(u.role as StaffRole)) return true;
  if (Array.isArray(u.staffRoles)) {
    return u.staffRoles.some((r) => allowed.includes(r as StaffRole));
  }
  return false;
}

function getConfiguredAdminEmails(): string[] {
  const envAdmins = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const configAdmins = (businessConfig.defaultAdminEmails || []).map((s) =>
    s.trim().toLowerCase(),
  );
  return Array.from(new Set([...envAdmins, ...configAdmins]));
}

async function syncUserPostAuth(newUser: { id: string; email: string; name?: string | null }) {
  try {
    const db = getDb();
    const emailLower = newUser.email.trim().toLowerCase();
    const adminEmails = getConfiguredAdminEmails();

    if (adminEmails.includes(emailLower)) {
      await db
        .update(schema.user)
        .set({
          role: "super_admin",
          staffRoles: [...STAFF_ROLES],
          updatedAt: new Date(),
        })
        .where(eq(schema.user.id, newUser.id));
    }

    // Link any existing organizations matching billingEmail that don't yet have this user as a member
    const matchingOrgs = await db
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.billingEmail, emailLower));

    for (const org of matchingOrgs) {
      await db
        .insert(schema.organizationMembers)
        .values({
          organizationId: org.id,
          userId: newUser.id,
          memberRole: "owner",
        })
        .onConflictDoNothing();
    }

    // Link any orders matching this org with null userId
    if (matchingOrgs.length > 0) {
      for (const org of matchingOrgs) {
        await db
          .update(schema.orders)
          .set({ userId: newUser.id })
          .where(isNull(schema.orders.userId));
      }
    }
  } catch (error) {
    console.error("Post-auth organization/admin sync warning:", error);
  }
}

let _auth: ReturnType<typeof createAuth> | null = null;

function createAuth() {
  const db = getDb();
  const secret =
    process.env.BETTER_AUTH_SECRET ||
    process.env.AUTH_SECRET ||
    "dev-only-change-before-production-32chars";

  return betterAuth({
    secret,
    baseURL: process.env.BETTER_AUTH_URL || undefined,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    trustedOrigins: [
      "https://www.thetechspectra.com",
      "https://thetechspectra.com",
      "https://*.vercel.app",
      "http://localhost:3000",
    ],
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 8,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          defaultValue: "customer",
          input: false,
        },
        staffRoles: {
          type: "json",
          defaultValue: [],
          input: false,
        },
        phone: {
          type: "string",
          required: false,
        },
        timezone: {
          type: "string",
          required: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (createdUser) => {
            if (createdUser.email) {
              await syncUserPostAuth({
                id: createdUser.id,
                email: createdUser.email,
                name: createdUser.name,
              });
            }
          },
        },
      },
      session: {
        create: {
          after: async (createdSession) => {
            try {
              const rows = await getDb()
                .select({
                  id: schema.user.id,
                  email: schema.user.email,
                  name: schema.user.name,
                })
                .from(schema.user)
                .where(eq(schema.user.id, createdSession.userId))
                .limit(1);
              if (rows[0]) {
                await syncUserPostAuth(rows[0]);
              }
            } catch {
              // ignore non-fatal sync
            }
          },
        },
      },
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    plugins: [nextCookies()],
  });
}

export function getAuth() {
  if (!_auth) {
    _auth = createAuth();
  }
  return _auth;
}

export async function getServerSession() {
  try {
    const hdrs = await headers();
    const sessionData = await getAuth().api.getSession({
      headers: hdrs,
    });
    if (!sessionData?.user) return null;

    // Fetch authoritative role/staffRoles from DB so role updates take effect immediately
    const db = getDb();
    const [dbUser] = await db
      .select()
      .from(schema.user)
      .where(eq(schema.user.id, sessionData.user.id))
      .limit(1);

    if (!dbUser) return null;

    if (
      dbUser.email &&
      getConfiguredAdminEmails().includes(dbUser.email.trim().toLowerCase()) &&
      dbUser.role !== "super_admin"
    ) {
      await syncUserPostAuth({
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
      });
      const [promoted] = await db
        .select()
        .from(schema.user)
        .where(eq(schema.user.id, sessionData.user.id))
        .limit(1);
      if (promoted) {
        return {
          session: sessionData.session,
          user: promoted,
        };
      }
    }

    return {
      session: sessionData.session,
      user: dbUser,
    };
  } catch {
    return null;
  }
}
