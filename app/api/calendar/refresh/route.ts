import { NextResponse } from "next/server";
import { refreshCalendar } from "@/lib/email/refresh";

export async function POST() {
  const result = await refreshCalendar();
  return NextResponse.json(result);
}
