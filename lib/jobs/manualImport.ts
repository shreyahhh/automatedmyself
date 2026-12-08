import { extractSkills, classifyRole, detectWorkMode, guessSeniority, makeDedupeKey } from "@/lib/jobs/classify";
import type { LLMRequest } from "@/lib/llm/provider";
import type { NormalizedJob } from "./sources/types";

const KNOWN_LOCATIONS = [
  "Noida", "Delhi NCR", "Gurugram", "Gurgaon", "Bangalore", "Bengaluru", "Mumbai", "Pune",
  "Hyderabad", "Chennai", "Remote-India", "Remote-Global", "Remote",
];

export interface ManualImportFields {
  title: string;
  company: string;
  location: string | null;
  applyUrl: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
}

/** Deterministic, no LLM required — works even in mock mode or if the LLM provider gives unusable output. */
export function heuristicExtract(rawText: string, sourceUrl?: string): Partial<NormalizedJob> {
  const text = rawText.trim();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const title = lines[0]?.slice(0, 140) ?? "Untitled role";

  const companyMatch = text.match(/(?:^|\n)\s*(?:company|at)\s*:?\s*([A-Z][\w&.,'\- ]{1,60})/i);
  const company = companyMatch?.[1]?.trim() ?? lines[1]?.slice(0, 80) ?? "Unknown company";

  const location = KNOWN_LOCATIONS.find((loc) => text.toLowerCase().includes(loc.toLowerCase())) ?? null;

  // "LPA"/"lakhs" figures are always expressed as raw annual rupees internally (1 LPA = 100,000 INR).
  const salaryMatch = text.match(/(?:₹|rs\.?|inr)\s*([\d.]+)\s*(?:-|to)?\s*([\d.]+)?\s*(lpa|lakhs?)/i);
  const salaryMin = salaryMatch ? Number(salaryMatch[1]) * 100_000 : undefined;
  const salaryMax = salaryMatch?.[2] ? Number(salaryMatch[2]) * 100_000 : undefined;

  return {
    dedupeKey: makeDedupeKey(company, title, location),
    title,
    company,
    location,
    workMode: detectWorkMode(text, location),
    salaryMin,
    salaryMax,
    salaryCurrency: salaryMatch ? "INR" : undefined,
    salaryPeriod: salaryMatch ? "year" : undefined,
    postedAt: null,
    dateUnknown: true,
    source: "manual",
    sourceUrl: sourceUrl ?? "",
    applyUrl: sourceUrl ?? "",
    description: text,
    requiredSkills: extractSkills(text),
    seniority: guessSeniority(title),
    roleCategory: classifyRole(title),
    mentionsCoverLetter: /cover letter/i.test(text),
    mentionsScreeningQuestions: /screening question|why do you want to work/i.test(text),
  };
}

export function buildManualImportPrompt(rawText: string): LLMRequest {
  return {
    systemPrompt:
      "You extract structured fields from a pasted job posting. Reply with ONLY a JSON object (no markdown fences, no commentary) with keys: title, company, location, workMode (remote|hybrid|onsite|unknown), salaryMin, salaryMax, salaryCurrency, requiredSkills (string array), seniority. Use null for anything not present. Never invent facts not present in the text.",
    userPrompt: `Job posting:\n\n${rawText}`,
  };
}

export function parseLLMJobJson(text: string): Partial<NormalizedJob> | null {
  try {
    const cleaned = text.replace(/```json|```/g, "").trim();
    const json = JSON.parse(cleaned);
    return {
      title: json.title ?? undefined,
      company: json.company ?? undefined,
      location: json.location ?? null,
      workMode: json.workMode ?? "unknown",
      salaryMin: json.salaryMin ?? undefined,
      salaryMax: json.salaryMax ?? undefined,
      salaryCurrency: json.salaryCurrency ?? undefined,
      requiredSkills: Array.isArray(json.requiredSkills) ? json.requiredSkills : [],
      seniority: json.seniority ?? undefined,
    };
  } catch {
    return null;
  }
}
