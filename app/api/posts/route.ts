import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { posts } from "@/lib/db/schema";
import { generatePost, finalizePastedPost, type GeneratePostRequest } from "@/lib/posts/generate";

export async function GET() {
  const rows = await db.select().from(posts);
  const sorted = rows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return NextResponse.json({ posts: sorted });
}

export async function POST(req: Request) {
  const body = (await req.json()) as GeneratePostRequest & { pastedText?: string };

  if (body.pastedText) {
    const result = await finalizePastedPost(body.pillarId, body.format, body.pastedText);
    return NextResponse.json(result);
  }

  const result = await generatePost(body);
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
