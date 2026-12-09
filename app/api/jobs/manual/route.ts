import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { getJobPreferences, getResume } from "@/lib/profile";
import { getLLMProvider } from "@/lib/llm";
import { heuristicExtract, buildManualImportPrompt, parseLLMJobJson } from "@/lib/jobs/manualImport";
import { buildComparablesByGroup } from "@/lib/jobs/comparables";
import { upsertJob, buildPreferenceSignals } from "@/lib/jobs/refresh";
import { db } from "@/lib/db/client";
import { jobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import type { NormalizedJob } from "@/lib/jobs/sources/types";

export async function POST(req: Request) {
  const body = await req.json();
  const text: string = body.text ?? "";
  const sourceUrl: string | undefined = body.sourceUrl;
  if (!text.trim()) return NextResponse.json({ error: "Paste a job description or URL first." }, { status: 400 });

  const settings = await getSettings();
  const heuristic = heuristicExtract(text, sourceUrl);

  async function save(fields: Partial<NormalizedJob>) {
    const job: NormalizedJob = {
      dedupeKey: heuristic.dedupeKey!,
      title: fields.title ?? heuristic.title!,
      company: fields.company ?? heuristic.company!,
      location: fields.location ?? heuristic.location ?? null,
      workMode: fields.workMode ?? heuristic.workMode ?? "unknown",
      salaryMin: fields.salaryMin ?? heuristic.salaryMin,
      salaryMax: fields.salaryMax ?? heuristic.salaryMax,
      salaryCurrency: fields.salaryCurrency ?? heuristic.salaryCurrency,
      salaryPeriod: heuristic.salaryPeriod,
      postedAt: null,
      dateUnknown: true,
      source: "manual",
      sourceUrl: sourceUrl ?? "",
      applyUrl: sourceUrl ?? "",
      description: text,
      requiredSkills: fields.requiredSkills?.length ? fields.requiredSkills : heuristic.requiredSkills ?? [],
      seniority: fields.seniority ?? heuristic.seniority,
      roleCategory: heuristic.roleCategory,
      mentionsCoverLetter: heuristic.mentionsCoverLetter ?? false,
      mentionsScreeningQuestions: heuristic.mentionsScreeningQuestions ?? false,
    };
    const prefs = getJobPreferences();
    const resumeText = await getResume();
    const comparables = await buildComparablesByGroup();
    const signals = await buildPreferenceSignals();
    const id = await upsertJob(job, prefs, resumeText, comparables, signals);
    const [saved] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
    return saved;
  }

  // Paste-back from copy-prompt mode: the user ran the prompt themselves and pasted the JSON result.
  if (body.pastedJson) {
    const parsed = parseLLMJobJson(body.pastedJson);
    const job = await save(parsed ?? {});
    return NextResponse.json({ job });
  }

  if (settings.mockMode) {
    const job = await save({});
    return NextResponse.json({ job });
  }

  const provider = getLLMProvider(settings.llmProvider, settings.mockMode);
  const result = await provider.generate(buildManualImportPrompt(text));

  if (result.mode === "copy-prompt") {
    return NextResponse.json({ mode: "copy-prompt", prompt: result.prompt, heuristic });
  }

  const parsed = parseLLMJobJson(result.text);
  const job = await save(parsed ?? {});
  return NextResponse.json({ job });
}
