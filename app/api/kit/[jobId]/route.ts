import { eq, desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { generatedContent } from "@/lib/db/schema";
import { getResume } from "@/lib/profile";
import { findReferencedBullets } from "@/lib/kit/provenance";

export async function GET(_req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const items = await db
    .select()
    .from(generatedContent)
    .where(eq(generatedContent.jobId, jobId))
    .orderBy(desc(generatedContent.createdAt));

  const resumeText = await getResume();
  const withProvenance = items.map((item) =>
    item.kind === "cover_letter" ? { ...item, referencedBullets: findReferencedBullets(resumeText, item.content) } : item
  );

  return NextResponse.json({ items: withProvenance });
}
