import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { jobs } from "@/lib/db/schema";
import { nowIso } from "@/lib/time";

const VALID_STATUSES = ["New", "Interested", "Applied", "Interviewing", "Offer", "Rejected", "Skipped"];

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ job });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  if (body.status && !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  if (body.status) {
    update.status = body.status;
    update.statusUpdatedAt = nowIso();
  }

  await db.update(jobs).set(update).where(eq(jobs.id, id));
  const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  return NextResponse.json({ job });
}
