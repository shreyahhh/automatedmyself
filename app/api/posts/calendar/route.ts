import { NextResponse } from "next/server";
import { PILLARS } from "@/lib/posts/pillars";
import { generatePost } from "@/lib/posts/generate";

/** Generates one draft post idea per day for the next 7 days, cycling through the content pillars. */
export async function POST() {
  const created = [];
  for (let i = 0; i < 7; i++) {
    const pillar = PILLARS[i % PILLARS.length]!;
    const result = await generatePost({ pillarId: pillar.id, format: "single", mode: "template" });
    if ("post" in result) created.push(result.post);
  }
  return NextResponse.json({ posts: created });
}
