import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { emails } from "@/lib/db/schema";

export async function GET() {
  const rows = await db.select().from(emails);
  const sorted = rows.sort((a, b) => b.priorityScore - a.priorityScore || new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());
  return NextResponse.json({ emails: sorted });
}
