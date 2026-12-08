import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { projects } from "@/lib/db/schema";

const VALID = ["Complete", "Paused", "Active"];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  if (body.manualStatus !== null && !VALID.includes(body.manualStatus)) {
    return NextResponse.json({ error: "Invalid manualStatus" }, { status: 400 });
  }
  await db.update(projects).set({ manualStatus: body.manualStatus }).where(eq(projects.id, id));
  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return NextResponse.json({ project });
}
