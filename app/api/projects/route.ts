import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { projects } from "@/lib/db/schema";

export async function GET() {
  const rows = await db.select().from(projects);
  const sorted = rows.sort((a, b) => {
    const aTime = a.lastCommitAt ? new Date(a.lastCommitAt).getTime() : 0;
    const bTime = b.lastCommitAt ? new Date(b.lastCommitAt).getTime() : 0;
    return bTime - aTime;
  });
  return NextResponse.json({ projects: sorted });
}
