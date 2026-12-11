import type { LLMRequest } from "@/lib/llm/provider";
import type { Profile } from "@/lib/profile";

export type Tone = "concise" | "warm" | "formal";

export interface PromptJobContext {
  title: string;
  company: string;
  description: string;
  requiredSkills: string[];
}

export interface PromptContext {
  job: PromptJobContext;
  profile: Profile;
  resumeText: string;
  storiesText: string;
  tone: Tone;
  /** Short summary of active GitHub projects (see Phase 4), appended as extra real context. */
  projectsText?: string;
  /** Approved past drafts of the same kind, for "sound like me" — same pattern as Post studio. */
  styleExamples?: string[];
}

const TONE_HINT: Record<Tone, string> = {
  concise: "Keep it tight and direct — short sentences, no filler.",
  warm: "Warm and personable, while staying professional.",
  formal: "Formal and polished, suitable for a traditional corporate application.",
};

const COMMON_RULES =
  "Never invent facts, companies, numbers or metrics that aren't given to you. If something would need a specific number you don't have, phrase it qualitatively instead. Only write about product management and software development topics.";

function profileBlock(profile: Profile): string {
  return `Candidate profile:\n- Name: {{NAME}}\n- Years of experience: ${profile.years_of_experience ?? "unknown"}\n- Location: ${profile.location ?? "unknown"}\n- Work authorization: ${profile.work_authorization ?? "unknown"}`;
}

function styleBlock(examples?: string[]): string {
  if (!examples || examples.length === 0) return "";
  return `\n\nMatch the voice of these examples of the candidate's own past approved drafts of this same kind:\n${examples.map((e) => `- ${e}`).join("\n")}`;
}

export function buildCoverLetterPrompt(ctx: PromptContext): LLMRequest {
  return {
    systemPrompt: `You write a tailored ~250 word cover letter for a product management / software engineering candidate. ${TONE_HINT[ctx.tone]} ${COMMON_RULES} Cite real projects/skills from the resume (and active GitHub projects, if given) provided — don't invent ones.${styleBlock(ctx.styleExamples)}`,
    userPrompt: `${profileBlock(ctx.profile)}\n\nResume:\n${ctx.resumeText}\n\nSTAR stories:\n${ctx.storiesText}${ctx.projectsText ? `\n\nActive GitHub projects:\n${ctx.projectsText}` : ""}\n\nJob:\n${ctx.job.title} at ${ctx.job.company}\n${ctx.job.description}\n\nWrite the cover letter now (just the letter, no preamble).`,
  };
}

export function buildColdEmailPrompt(ctx: PromptContext): LLMRequest {
  return {
    systemPrompt: `You write a short cold email / LinkedIn note (under 120 words) to a hiring manager or founder about an open role. ${TONE_HINT[ctx.tone]} ${COMMON_RULES}${styleBlock(ctx.styleExamples)}`,
    userPrompt: `${profileBlock(ctx.profile)}\n\nResume highlights:\n${ctx.resumeText}\n\nJob:\n${ctx.job.title} at ${ctx.job.company}\n\nWrite the note now (include a subject line).`,
  };
}

export function buildAnswerPrompt(ctx: PromptContext, question: string): LLMRequest {
  return {
    systemPrompt: `You answer one job-application screening question for a PM/engineering candidate, in 2-5 sentences. ${TONE_HINT[ctx.tone]} ${COMMON_RULES}${styleBlock(ctx.styleExamples)}`,
    userPrompt: `${profileBlock(ctx.profile)}\n\nResume:\n${ctx.resumeText}\n\nSTAR stories:\n${ctx.storiesText}${ctx.projectsText ? `\n\nActive GitHub projects:\n${ctx.projectsText}` : ""}\n\nJob:\n${ctx.job.title} at ${ctx.job.company}\n${ctx.job.description}\n\nQuestion: "${question}"\n\nAnswer now (just the answer).`,
  };
}
