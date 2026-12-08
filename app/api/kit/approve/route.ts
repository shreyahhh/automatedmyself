import { randomUUID } from "node:crypto";
import { eq, and } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { generatedContent, answerBank } from "@/lib/db/schema";
import { nowIso } from "@/lib/time";

export async function PATCH(req: Request) {
  const { id }: { id: string } = await req.json();
  const [item] = await db.select().from(generatedContent).where(eq(generatedContent.id, id)).limit(1);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.update(generatedContent).set({ approved: true }).where(eq(generatedContent.id, id));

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

  return NextResponse.json({ ok: true });
}
