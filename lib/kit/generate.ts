import { randomUUID } from "node:crypto";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { jobs, generatedContent, answerBank, projects } from "@/lib/db/schema";
import { getSettings } from "@/lib/settings";
import { getProfile, getResume, getStories } from "@/lib/profile";
import { getLLMProvider } from "@/lib/llm";
import { nowIso } from "@/lib/time";
import { findStandardQuestion } from "@/lib/kit/questions";
import { computeFactualAnswer } from "@/lib/kit/factualAnswers";
import { templateAnswer, templateCoverLetter, templateColdEmail, templateCustomAnswer } from "@/lib/kit/templates";
import { buildAnswerPrompt, buildCoverLetterPrompt, buildColdEmailPrompt, type Tone } from "@/lib/kit/prompts";
import { findBestMatchingAnswer } from "@/lib/answers/matchQuestion";

export type GenerateKind = "cover_letter" | "cold_email" | "answer" | "custom_qa";
export type GenerateMode = "generate" | "template" | "reuse";

export interface GenerateRequest {
  jobId: string;
  kind: GenerateKind;
  tone?: Tone;
  questionId?: string; // for kind === "answer"
  question?: string; // for kind === "custom_qa"
  mode?: GenerateMode;
  pastedText?: string; // paste-back finalize after a copy-prompt response
  soundLikeMe?: boolean; // use your own approved drafts of this kind as style examples
}

export type GenerateResponse =
  | { item: typeof generatedContent.$inferSelect }
  | { mode: "copy-prompt"; prompt: string }
  | { error: string };

async function nextVersion(jobId: string, kind: string, question: string | null): Promise<number> {
  const rows = await db
    .select()
    .from(generatedContent)
    .where(and(eq(generatedContent.jobId, jobId), eq(generatedContent.kind, kind)))
    .orderBy(desc(generatedContent.version));
  const matching = question != null ? rows.filter((r) => r.question === question) : rows;
  return (matching[0]?.version ?? 0) + 1;
}

async function save(
  jobId: string,
  kind: GenerateKind,
  tone: Tone,
  question: string | null,
  content: string,
  providerUsed: string
) {
  const version = await nextVersion(jobId, kind, question);
  const row = {
    id: randomUUID(),
    jobId,
    kind,
    tone,
    question,
    content,
    version,
    approved: false,
    providerUsed,
    createdAt: nowIso(),
  };
  await db.insert(generatedContent).values(row);
  return row;
}

export async function generateContent(req: GenerateRequest): Promise<GenerateResponse> {
  const [job] = await db.select().from(jobs).where(eq(jobs.id, req.jobId)).limit(1);
  if (!job) return { error: "Job not found" };

  const settings = await getSettings();
  const tone = req.tone ?? settings.tone;
  const profile = getProfile();

  const questionText =
    req.kind === "answer"
      ? findStandardQuestion(req.questionId ?? "")?.text ?? null
      : req.kind === "custom_qa"
        ? req.question ?? null
        : null;

  // Factual standard questions always come straight from profile.yaml, never the LLM/template.
  if (req.kind === "answer" && req.questionId) {
    const standard = findStandardQuestion(req.questionId);
    if (standard?.factual) {
      const answer = computeFactualAnswer(req.questionId, profile) ?? "Not set in your profile yet.";
      const row = await save(req.jobId, "answer", tone, standard.text, answer, "factual");
      return { item: row };
    }
  }

  // Paste-back finalize after a copy-prompt round trip.
  if (req.pastedText) {
    const row = await save(req.jobId, req.kind, tone, questionText, req.pastedText, `${settings.llmProvider} (pasted)`);
    return { item: row };
  }

  const jobCtx = { title: job.title, company: job.company, description: job.description, requiredSkills: job.requiredSkills as string[] };

  if (req.mode === "reuse" && questionText) {
    const [exact] = await db
      .select()
      .from(answerBank)
      .where(and(eq(answerBank.question, questionText), eq(answerBank.approved, true)))
      .limit(1);

    if (exact) {
      const row = await save(req.jobId, req.kind, tone, questionText, exact.answer, "answer-bank");
      return { item: row };
    }

    // No exact match — try a paraphrase match (e.g. "why do you want to work here" vs "why are
    // you interested in working at our company") instead of giving up immediately.
    const allBankEntries = await db.select().from(answerBank);
    const fuzzy = findBestMatchingAnswer(questionText, allBankEntries);
    if (fuzzy) {
      const row = await save(req.jobId, req.kind, tone, questionText, fuzzy.answer, `answer-bank (similar: "${fuzzy.question}")`);
      return { item: row };
    }

    return { error: "No approved answer bank entry close enough to this question yet." };
  }

  if (req.mode === "template") {
    const resumeText = await getResume();
    const storiesText = getStories();
    let content: string;
    if (req.kind === "cover_letter") content = templateCoverLetter(jobCtx, profile, resumeText);
    else if (req.kind === "cold_email") content = templateColdEmail(jobCtx, profile);
    else if (req.kind === "answer" && req.questionId) content = templateAnswer(req.questionId, jobCtx, profile, storiesText);
    else if (req.kind === "custom_qa" && req.question) content = templateCustomAnswer(req.question, jobCtx);
    else return { error: "Missing question for this content kind." };
    const row = await save(req.jobId, req.kind, tone, questionText, content, "template");
    return { item: row };
  }

  // Default: ask the configured LLM provider (mock/ollama/copy-prompt).
  const resumeText = await getResume();
  const storiesText = getStories();
  const projectsText = await buildProjectsContext();
  const examples = req.soundLikeMe ? await styleExamples(req.kind) : undefined;
  const promptCtx = { job: jobCtx, profile, resumeText, storiesText, tone, projectsText, styleExamples: examples };

  const prompt =
    req.kind === "cover_letter"
      ? buildCoverLetterPrompt(promptCtx)
      : req.kind === "cold_email"
        ? buildColdEmailPrompt(promptCtx)
        : questionText
          ? buildAnswerPrompt(promptCtx, questionText)
          : null;

  if (!prompt) return { error: "Missing question text for this content kind." };

  const provider = getLLMProvider(settings.llmProvider, settings.mockMode);
  const result = await provider.generate(prompt);

  if (result.mode === "copy-prompt") {
    return { mode: "copy-prompt", prompt: result.prompt };
  }

  const row = await save(req.jobId, req.kind, tone, questionText, result.text, result.provider);
  return { item: row };
}

/** Your own approved past drafts of this same kind, newest first — for "sound like me". */
async function styleExamples(kind: GenerateKind): Promise<string[] | undefined> {
  const approved = await db
    .select()
    .from(generatedContent)
    .where(and(eq(generatedContent.kind, kind), eq(generatedContent.approved, true)))
    .orderBy(desc(generatedContent.createdAt))
    .limit(5);
  return approved.length > 0 ? approved.map((r) => r.content) : undefined;
}

/** Phase 4: active/manually-marked GitHub projects, summarized for cover letter / answer prompts. */
async function buildProjectsContext(): Promise<string | undefined> {
  const all = await db.select().from(projects);
  const active = all.filter((p) => (p.manualStatus ?? p.activityStatus) === "Active" || p.manualStatus === "Complete");
  if (active.length === 0) return undefined;
  return active
    .slice(0, 5)
    .map((p) => `- ${p.name}${p.description ? `: ${p.description}` : ""} (${(p.languages as string[]).join(", ")})`)
    .join("\n");
}
