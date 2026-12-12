import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { emails, jobs } from "@/lib/db/schema";
import { getSettings } from "@/lib/settings";
import { parseFromHeader } from "@/lib/email/priority";
import { createGmailDraft } from "@/lib/google/gmail";
import { nowIso } from "@/lib/time";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const [email] = await db.select().from(emails).where(eq(emails.id, id)).limit(1);
  if (!email) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const update: Record<string, unknown> = {};
  if (typeof body.suggestedReply === "string") update.suggestedReply = body.suggestedReply;

  if (body.statusChange && email.linkedJobId) {
    await db.update(jobs).set({ status: body.statusChange, statusUpdatedAt: nowIso() }).where(eq(jobs.id, email.linkedJobId));
  }

  if (body.saveDraft) {
    const settings = await getSettings();
    const { email: toAddr } = parseFromHeader(email.fromAddr);
    if (!settings.mockMode) {
      try {
        await createGmailDraft(toAddr, `Re: ${email.subject}`, body.suggestedReply ?? email.suggestedReply ?? "", email.threadId);
      } catch (err) {
        return NextResponse.json({ error: (err as Error).message }, { status: 400 });
      }
    }
    update.draftSaved = true;
  }

  await db.update(emails).set(update).where(eq(emails.id, id));
  const [updated] = await db.select().from(emails).where(eq(emails.id, id)).limit(1);
  return NextResponse.json({ email: updated });
}

// Soft-hide only — the Gmail scope this app requests is read-only (see SETUP.md §5), so this
// can never touch the real message. It just stops showing up here.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [email] = await db.select().from(emails).where(eq(emails.id, id)).limit(1);
  if (!email) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.update(emails).set({ hidden: true }).where(eq(emails.id, id));
  return NextResponse.json({ ok: true });
}
