import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { emails } from "@/lib/db/schema";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const includeHidden = searchParams.get("all") === "true";

  const rows = await db.select().from(emails);
  const visible = includeHidden ? rows : rows.filter((e) => !e.hidden);
  const sorted = visible.sort(
    (a, b) => b.priorityScore - a.priorityScore || new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
  );
  return NextResponse.json({ emails: sorted });
}
