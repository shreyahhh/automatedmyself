import { NextResponse } from "next/server";
import { refreshProjects } from "@/lib/github/refresh";

export async function POST() {
  const result = await refreshProjects();
  return NextResponse.json(result);
}
