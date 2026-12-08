import { NextResponse } from "next/server";
import { generateContent, type GenerateRequest } from "@/lib/kit/generate";

export async function POST(req: Request) {
  const body = (await req.json()) as GenerateRequest;
  if (!body.jobId || !body.kind) {
    return NextResponse.json({ error: "jobId and kind are required" }, { status: 400 });
  }
  const result = await generateContent(body);
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
