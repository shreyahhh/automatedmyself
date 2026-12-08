import { NextResponse } from "next/server";
import { refreshEmails } from "@/lib/email/refresh";

export async function POST() {
  const result = await refreshEmails();
  return NextResponse.json(result);
}
