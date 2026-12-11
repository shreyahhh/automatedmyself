import { cachedFetchJson } from "@/lib/cache/httpCache";
import { config } from "@/lib/config";
import {
  classifyRole,
  detectWorkMode,
  extractSkills,
  guessSeniority,
  makeDedupeKey,
  mentionsCoverLetter,
  mentionsScreeningQuestions,
} from "@/lib/jobs/classify";
import type { JobFilters, JobSource, NormalizedJob } from "./types";

interface JoobleJob {
  id: string | number;
  title: string;
  location?: string;
  company?: string;
  snippet?: string;
  salary?: string;
  link: string;
  updated?: string;
  source?: string;
}
interface JoobleResponse {
  totalCount?: number;
  jobs?: JoobleJob[];
}

function parseSalary(raw?: string): { min?: number; max?: number; currency?: string } {
  if (!raw) return {};
  const match = raw.replace(/,/g, "").match(/(\$|€|£|₹)?\s*(\d+)\s*(?:-|to)?\s*(\d+)?/);
  if (!match) return {};
  const symbolToCurrency: Record<string, string> = { "$": "USD", "€": "EUR", "£": "GBP", "₹": "INR" };
  const currency = match[1] ? symbolToCurrency[match[1]] : undefined;
  const min = Number(match[2]);
  const max = match[3] ? Number(match[3]) : undefined;
  return { min: Number.isFinite(min) ? min : undefined, max, currency };
}

/**
 * Enabled only when JOOBLE_API_KEY is set — free key issued on request at jooble.org/api/about.
 * Jooble aggregates thousands of job sites (including most major Indian portals) under its own
 * agreements, so this is a legitimate way to get that coverage without scraping those sites directly.
 * Built against Jooble's documented POST /api/{key} shape — unverified end-to-end (no key existed to
 * test against), same caveat as the Adzuna source.
 */
export const joobleSource: JobSource = {
  name: "jooble",

  async fetch(filters: JobFilters): Promise<NormalizedJob[]> {
    if (!config.joobleApiKey) return [];

    try {
      const keywords = filters.roles[0] ?? "product manager";
      const location = filters.locations.find((l) => !/remote/i.test(l)) ?? "India";
      const data = await cachedFetchJson<JoobleResponse>(`https://jooble.org/api/${config.joobleApiKey}`, {
        cacheKey: `jooble:${keywords}:${location}`,
        source: "jooble",
        method: "POST",
        body: { keywords, location },
      });
      if (!data?.jobs) return [];

      return data.jobs.map((job) => {
        const description = job.snippet ?? "";
        const location = job.location ?? null;
        const company = job.company ?? "Unknown company";
        const salary = parseSalary(job.salary);
        return {
          dedupeKey: makeDedupeKey(company, job.title, location),
          title: job.title,
          company,
          location,
          workMode: detectWorkMode(description, location),
          salaryMin: salary.min,
          salaryMax: salary.max,
          salaryCurrency: salary.currency,
          salaryPeriod: salary.min ? ("year" as const) : undefined,
          postedAt: job.updated ?? null,
          dateUnknown: !job.updated,
          source: "jooble",
          sourceUrl: job.link,
          applyUrl: job.link,
          description,
          requiredSkills: extractSkills(description),
          seniority: guessSeniority(job.title),
          roleCategory: classifyRole(job.title),
          mentionsCoverLetter: mentionsCoverLetter(description),
          mentionsScreeningQuestions: mentionsScreeningQuestions(description),
        };
      });
    } catch (err) {
      console.warn("[jooble] failed:", (err as Error).message);
      return [];
    }
  },
};
