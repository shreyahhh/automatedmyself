import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { answerBank } from "@/lib/db/schema";
import { nowIso } from "@/lib/time";

export async function GET() {
  const items = await db.select().from(answerBank);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const body = await req.json();
  const id = randomUUID();
  await db.insert(answerBank).values({
    id,
    question: body.question,
    answer: body.answer,
    sourceJobId: body.sourceJobId ?? null,
    approved: true,
    createdAt: nowIso(),
  });
  return NextResponse.json({ ok: true, id });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  // A question seeded blank (from "Load common questions") has approved=false until it has a
  // real answer — this is also what makes it eligible for "Reuse from Answer Bank" on a job page,
  // so writing an answer here has to flip it, not just update the text.
  const answer: string = body.answer ?? "";
  await db
    .update(answerBank)
    .set({ question: body.question, answer, approved: answer.trim() !== "" })
    .where(eq(answerBank.id, body.id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { id } = await req.json();
  await db.delete(answerBank).where(eq(answerBank.id, id));
  return NextResponse.json({ ok: true });
}
