import { randomUUID } from "node:crypto";
import { eq, desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { documents } from "@/lib/db/schema";
import { hasValidSession } from "@/lib/documents/session";
import { getSupabaseClient } from "@/lib/documents/supabaseClient";
import { validateDocumentUpload, sanitizeStorageFilename } from "@/lib/documents/validate";
import { config } from "@/lib/config";
import { nowIso } from "@/lib/time";

export async function GET() {
  if (!(await hasValidSession())) return NextResponse.json({ error: "locked" }, { status: 401 });
  const rows = await db.select().from(documents).orderBy(desc(documents.uploadedAt));
  return NextResponse.json({ documents: rows });
}

export async function POST(req: Request) {
  if (!(await hasValidSession())) return NextResponse.json({ error: "locked" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file");
  const category = String(form.get("category") ?? "Other");
  const notesRaw = form.get("notes");
  const notes = notesRaw ? String(notesRaw) : null;

  if (!(file instanceof File)) return NextResponse.json({ error: "No file provided." }, { status: 400 });

  const validationError = validateDocumentUpload({ sizeBytes: file.size, mimeType: file.type, category });
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

  const id = randomUUID();
  const storagePath = `${id}-${sanitizeStorageFilename(file.name)}`;

  try {
    const supabase = getSupabaseClient();
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error } = await supabase.storage.from(config.documentsBucket).upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw error;
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }

  await db.insert(documents).values({
    id,
    filename: file.name,
    category,
    notes,
    storagePath,
    mimeType: file.type,
    sizeBytes: file.size,
    uploadedAt: nowIso(),
  });

  const [row] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  return NextResponse.json({ document: row });
}
