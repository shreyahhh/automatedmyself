import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { calendarEvents } from "@/lib/db/schema";

export async function GET() {
  const rows = await db.select().from(calendarEvents);
  const sorted = rows.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  return NextResponse.json({ events: sorted });
}
