import { NextResponse } from "next/server";
import { refreshJobs } from "@/lib/jobs/refresh";

export async function POST() {
  const result = await refreshJobs();
  return NextResponse.json(result);
}
