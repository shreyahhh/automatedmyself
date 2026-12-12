import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { jobs, answerBank } from "@/lib/db/schema";
import { getResume } from "@/lib/profile";
import { findReferencedBullets } from "@/lib/kit/provenance";

export async function GET(_req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const resumeText = await getResume();
  const resumeBullets = findReferencedBullets(resumeText, job.description);

  const allAnswers = await db.select().from(answerBank);
  const readyAnswersCount = allAnswers.filter((a) => a.answer.trim() !== "").length;

  return NextResponse.json({
    matchReasons: job.matchReasons,
    resumeBullets,
    readyAnswersCount,
  });
}
