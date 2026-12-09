import { randomUUID } from "node:crypto";
import { eq, and } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { generatedContent, answerBank, jobs } from "@/lib/db/schema";
import { nowIso } from "@/lib/time";

// Approving a cover letter is the clear "I'm using this" signal (unlike Copy, which you might
// hit just to re-read a draft) — treat it as moving the job into your pipeline.
const AUTO_APPLY_FROM_STATUSES = ["New", "Interested"];

export async function PATCH(req: Request) {
  const { id }: { id: string } = await req.json();
  const [item] = await db.select().from(generatedContent).where(eq(generatedContent.id, id)).limit(1);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.update(generatedContent).set({ approved: true }).where(eq(generatedContent.id, id));

  let jobStatusChanged = false;
  if (item.kind === "cover_letter" && item.jobId) {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, item.jobId)).limit(1);
    if (job && AUTO_APPLY_FROM_STATUSES.includes(job.status)) {
      await db.update(jobs).set({ status: "Applied", statusUpdatedAt: nowIso() }).where(eq(jobs.id, item.jobId));
      jobStatusChanged = true;
    }
  }

  if (item.question) {
    const [existing] = await db
      .select()
      .from(answerBank)
      .where(and(eq(answerBank.question, item.question), eq(answerBank.sourceJobId, item.jobId ?? "")))
      .limit(1);
    if (existing) {
      await db.update(answerBank).set({ answer: item.content, approved: true }).where(eq(answerBank.id, existing.id));
    } else {
      await db.insert(answerBank).values({
        id: randomUUID(),
        question: item.question,
        answer: item.content,
        sourceJobId: item.jobId,
        approved: true,
        createdAt: nowIso(),
      });
    }
  }

  return NextResponse.json({ ok: true, jobStatusChanged });
}
