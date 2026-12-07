import { NextRequest } from "next/server";
import { put } from "@vercel/blob";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@db/index";
import { getServerSession, isStaffUser } from "@lib/auth";
import { canAccessProject, recordAuditLog } from "@lib/workflows";

export const runtime = "nodejs";

const ALLOWED_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "pdf",
  "xlsx",
  "xls",
  "csv",
  "doc",
  "docx",
  "txt",
]);

const MAX_FILE_BYTES = 25 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const sessionData = await getServerSession();
  if (!sessionData) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const projectId = String(formData.get("projectId") || "");
  const phaseId = formData.get("phaseId") ? String(formData.get("phaseId")) : null;
  const taskId = formData.get("taskId") ? String(formData.get("taskId")) : null;
  const ticketId = formData.get("ticketId") ? String(formData.get("ticketId")) : null;
  const category = String(formData.get("category") || "phase_snapshot");
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const customerVisibleRaw = formData.get("customerVisible");
  const file = formData.get("file");

  if (!projectId || !(file instanceof File)) {
    return Response.json(
      { error: "projectId and file are required." },
      { status: 400 },
    );
  }

  const access = await canAccessProject(sessionData.user, projectId);
  if (!access.allowed || !access.project) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return Response.json(
      {
        error:
          "Unsupported file type. Allowed formats: PNG, JPG, WEBP, PDF, XLSX, XLS, CSV, DOCX, TXT.",
      },
      { status: 400 },
    );
  }

  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return Response.json(
      { error: "File size must be between 1 byte and 25 MB." },
      { status: 400 },
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const blobPath = `projects/${access.project.id}/${Date.now()}-${safeName}`;
  const blob = await put(blobPath, file, {
    access: "private",
    contentType: file.type || "application/octet-stream",
  });

  const staff = isStaffUser(sessionData.user);
  const customerVisible = staff ? customerVisibleRaw !== "false" : true;
  const db = getDb();

  if (phaseId) {
    const [validPhase] = await db
      .select({ id: schema.projectPhases.id })
      .from(schema.projectPhases)
      .where(
        and(
          eq(schema.projectPhases.id, phaseId),
          eq(schema.projectPhases.projectId, access.project.id),
        ),
      )
      .limit(1);
    if (!validPhase) {
      return Response.json({ error: "Invalid phaseId." }, { status: 400 });
    }
  }

  const [attachment] = await db
    .insert(schema.attachments)
    .values({
      projectId: access.project.id,
      phaseId: phaseId || null,
      taskId: taskId || null,
      ticketId: ticketId || null,
      uploadedByUserId: sessionData.user.id,
      uploaderRole: staff ? "staff" : "customer",
      category,
      title: title || file.name,
      description: description || null,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      fileSizeBytes: file.size,
      blobPathname: blob.pathname,
      blobUrl: blob.url,
      customerVisible,
    })
    .returning();

  await recordAuditLog({
    actorUserId: sessionData.user.id,
    organizationId: access.project.organizationId,
    projectId: access.project.id,
    entityType: "attachment",
    entityId: attachment.id,
    action: "private_file_uploaded",
    metadata: { fileName: file.name, category, customerVisible },
  });

  const { blobUrl: _hidden, ...safeAttachment } = attachment;
  return Response.json({ attachment: safeAttachment }, { status: 201 });
}
