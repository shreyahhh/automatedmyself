import type { LLMRequest } from "@/lib/llm/provider";
import type { Pillar } from "./pillars";

export type Tone = "concise" | "warm" | "formal";
export type PostFormat = "single" | "thread" | "build_update";

const COMMON_RULES =
  "Only write about product management and software development topics. Never invent facts, companies, numbers or metrics that aren't given to you — phrase things qualitatively instead. Never use emoji spam or hashtag stuffing (at most one hashtag).";

export interface PostPromptContext {
  pillar: Pillar;
  format: PostFormat;
  tone: Tone;
  buildActivityText?: string;
  styleExamples?: string[]; // approved posts, for "sound like me"
}

function styleBlock(examples?: string[]): string {
  if (!examples || examples.length === 0) return "";
  return `\n\nMatch the voice of these examples of the author's past posts:\n${examples.map((e) => `- ${e}`).join("\n")}`;
}

export function buildPostPrompt(ctx: PostPromptContext): LLMRequest {
  const lengthRule =
    ctx.format === "single"
      ? "Write ONE post, 280 characters or fewer, no thread."
      : ctx.format === "thread"
        ? "Write a thread of 4 to 7 posts. Return ONLY a JSON array of strings, one per post, no commentary, no markdown fences."
        : "Write ONE short 'building in public' post (280 characters or fewer) based only on the real commit activity given.";

  const activityLine = ctx.buildActivityText ? `\n\nReal commit activity this week:\n${ctx.buildActivityText}` : "";

  return {
    systemPrompt: `You write a ${ctx.format === "thread" ? "Twitter/X thread" : "single Twitter/X post"} for a developer-turned-PM's personal account. ${lengthRule} ${COMMON_RULES}${styleBlock(ctx.styleExamples)}`,
    userPrompt: `Pillar: ${ctx.pillar.label} — ${ctx.pillar.description}\nTone: ${ctx.tone}${activityLine}\n\nWrite it now.`,
  };
}
