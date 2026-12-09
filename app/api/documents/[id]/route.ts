import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { documents } from "@/lib/db/schema";
import { hasValidSession } from "@/lib/documents/session";
import { getSupabaseClient } from "@/lib/documents/supabaseClient";
import { config } from "@/lib/config";

const SIGNED_URL_TTL_SECONDS = 60;

/** Redirects to a short-lived signed URL rather than ever handing out a permanent one. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasValidSession())) return NextResponse.json({ error: "locked" }, { status: 401 });

  const { id } = await params;
  const [doc] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage
      .from(config.documentsBucket)
      .createSignedUrl(doc.storagePath, SIGNED_URL_TTL_SECONDS, { download: doc.filename });
    if (error || !data?.signedUrl) throw error ?? new Error("Could not create a signed URL.");
    return NextResponse.redirect(data.signedUrl);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasValidSession())) return NextResponse.json({ error: "locked" }, { status: 401 });

  const { id } = await params;
  const [doc] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.storage.from(config.documentsBucket).remove([doc.storagePath]);
    if (error) throw error;
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }

  await db.delete(documents).where(eq(documents.id, id));
  return NextResponse.json({ ok: true });
}
