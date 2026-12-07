import { NextRequest } from "next/server";
import { get } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@db/index";
import { getServerSession } from "@lib/auth";
import { canAccessProject } from "@lib/workflows";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const sessionData = await getServerSession();
  if (!sessionData) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const [attachment] = await db
    .select()
    .from(schema.attachments)
    .where(eq(schema.attachments.id, params.id))
    .limit(1);

  if (!attachment) {
    return Response.json({ error: "File not found" }, { status: 404 });
  }

  const access = await canAccessProject(sessionData.user, attachment.projectId);
  if (!access.allowed) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!access.isStaff && !attachment.customerVisible) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const privateFile = await get(attachment.blobPathname, { access: "private" });
  if (!privateFile || privateFile.statusCode !== 200) {
    return Response.json({ error: "File stream unavailable" }, { status: 404 });
  }

  const downloadMode = request.nextUrl.searchParams.get("download") === "1";
  const disposition = downloadMode ? "attachment" : "inline";

  return new Response(privateFile.stream, {
    status: 200,
    headers: {
      "Content-Type": attachment.mimeType || "application/octet-stream",
      "Content-Disposition": `${disposition}; filename="${attachment.fileName.replace(/"/g, "")}"`,
      "Cache-Control": "private, max-age=60",
    },
  });
}
