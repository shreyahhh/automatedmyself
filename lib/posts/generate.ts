import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { posts } from "@/lib/db/schema";
import { getSettings } from "@/lib/settings";
import { getLLMProvider } from "@/lib/llm";
import { nowIso } from "@/lib/time";
import { findPillar } from "@/lib/posts/pillars";
import { getRecentBuildActivity, formatBuildActivity } from "@/lib/posts/buildUpdateContext";
import { templateSinglePost, templateThread, templateBuildUpdate } from "@/lib/posts/templates";
import { buildPostPrompt, type PostFormat, type Tone } from "@/lib/posts/prompts";

export interface GeneratePostRequest {
  pillarId: string;
  format: PostFormat;
  tone?: Tone;
  mode?: "generate" | "template";
  soundLikeMe?: boolean;
}

export type GeneratePostResponse =
  | { post: typeof posts.$inferSelect }
  | { mode: "copy-prompt"; prompt: string; pillarId: string; format: PostFormat; tone: Tone }
  | { error: string };

async function styleExamples(): Promise<string[]> {
  const approved = await db.select().from(posts).where(inArray(posts.status, ["Approved", "Posted"]));
  return approved.slice(0, 5).map((p) => p.content);
}

async function save(pillarId: string, format: PostFormat, content: string, threadParts: string[] | null) {
  const now = nowIso();
  const row = {
    id: randomUUID(),
    content,
    format,
    status: "Draft" as const,
    pillar: pillarId,
    threadParts,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(posts).values(row);
  return row;
}

export async function generatePost(req: GeneratePostRequest): Promise<GeneratePostResponse> {
  const pillar = findPillar(req.pillarId);
  if (!pillar) return { error: "Unknown pillar" };

  const settings = await getSettings();
  const tone = req.tone ?? settings.tone;

  // Fetched for every format, not just build_update — it's useful real-data context for
  // "building in public" posts under other pillars too.
  const activity = await getRecentBuildActivity();
  const activityText = formatBuildActivity(activity);

  if (req.mode === "template" || req.format === "build_update") {
    if (req.format === "single") {
      const row = await save(pillar.id, "single", templateSinglePost(pillar), null);
      return { post: row };
    }
    if (req.format === "thread") {
      const parts = templateThread(pillar);
      const row = await save(pillar.id, "thread", parts.join("\n\n"), parts);
      return { post: row };
    }
    // build_update is always deterministic from real data, template or not.
    const row = await save(pillar.id, "build_update", templateBuildUpdate(activity), null);
    return { post: row };
  }

  const examples = req.soundLikeMe ? await styleExamples() : undefined;
  const prompt = buildPostPrompt({ pillar, format: req.format, tone, buildActivityText: activityText, styleExamples: examples });

  const provider = getLLMProvider(settings.llmProvider, settings.mockMode);
  const result = await provider.generate(prompt);

  if (result.mode === "copy-prompt") {
    return { mode: "copy-prompt", prompt: result.prompt, pillarId: pillar.id, format: req.format, tone };
  }

  if (req.format === "thread") {
    let parts: string[];
    try {
      const cleaned = result.text.replace(/```json|```/g, "").trim();
      parts = JSON.parse(cleaned);
      if (!Array.isArray(parts)) throw new Error("not an array");
    } catch {
      parts = result.text.split("\n").filter(Boolean);
    }
    const row = await save(pillar.id, "thread", parts.join("\n\n"), parts);
    return { post: row };
  }

  const row = await save(pillar.id, req.format, result.text, null);
  return { post: row };
}

export async function finalizePastedPost(pillarId: string, format: PostFormat, pastedText: string): Promise<GeneratePostResponse> {
  if (format === "thread") {
    const parts = pastedText.split("\n").filter(Boolean);
    const row = await save(pillarId, "thread", parts.join("\n\n"), parts);
    return { post: row };
  }
  const row = await save(pillarId, format, pastedText, null);
  return { post: row };
}

export async function updatePostStatus(id: string, status: "Draft" | "Approved" | "Posted") {
  await db.update(posts).set({ status, updatedAt: nowIso() }).where(eq(posts.id, id));
}

export async function updatePostContent(id: string, content: string) {
  await db.update(posts).set({ content, updatedAt: nowIso() }).where(eq(posts.id, id));
}

export async function deletePost(id: string) {
  await db.delete(posts).where(eq(posts.id, id));
}
