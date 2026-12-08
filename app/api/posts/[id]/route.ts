import { NextResponse } from "next/server";
import { updatePostStatus, updatePostContent, deletePost } from "@/lib/posts/generate";

const VALID_STATUSES = ["Draft", "Approved", "Posted"];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  if (body.status) {
    if (!VALID_STATUSES.includes(body.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    await updatePostStatus(id, body.status);
  }
  if (typeof body.content === "string") {
    await updatePostContent(id, body.content);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await deletePost(id);
  return NextResponse.json({ ok: true });
}
