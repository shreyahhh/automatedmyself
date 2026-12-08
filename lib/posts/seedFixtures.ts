import { generatePost, updatePostStatus } from "@/lib/posts/generate";

export async function seedPosts(): Promise<void> {
  const a = await generatePost({ pillarId: "dev-to-pm", format: "single", mode: "template" });
  const b = await generatePost({ pillarId: "pm-lessons", format: "single", mode: "template" });
  const c = await generatePost({ pillarId: "building-in-public", format: "build_update" });

  if ("post" in b) await updatePostStatus(b.post.id, "Approved");
  if ("post" in c) await updatePostStatus(c.post.id, "Posted");

  console.log(`  posts: seeded ${[a, b, c].filter((r) => "post" in r).length}`);
}
