import { eq, desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { generatedContent } from "@/lib/db/schema";

export async function GET(_req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const items = await db
    .select()
    .from(generatedContent)
    .where(eq(generatedContent.jobId, jobId))
    .orderBy(desc(generatedContent.createdAt));
  return NextResponse.json({ items });
}
