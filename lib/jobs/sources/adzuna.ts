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

interface AdzunaJob {
  id: string;
  title: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
  description?: string;
  redirect_url: string;
  created?: string;
  salary_min?: number;
  salary_max?: number;
}
interface AdzunaResponse {
  results: AdzunaJob[];
}

/** Enabled only when ADZUNA_APP_ID/ADZUNA_APP_KEY are set — free developer account, no card. */
export const adzunaSource: JobSource = {
  name: "adzuna",

  async fetch(filters: JobFilters): Promise<NormalizedJob[]> {
    if (!config.adzunaAppId || !config.adzunaAppKey) return [];

    try {
      const what = encodeURIComponent(filters.roles[0] ?? "product manager");
      const url = `https://api.adzuna.com/v1/api/jobs/in/search/1?app_id=${config.adzunaAppId}&app_key=${config.adzunaAppKey}&results_per_page=50&what=${what}&max_days_old=${Math.ceil(
        filters.postedWithinHours / 24
      )}&content-type=application/json`;
      const data = await cachedFetchJson<AdzunaResponse>(url, { cacheKey: `adzuna:${what}`, source: "adzuna" });
      if (!data?.results) return [];

      return data.results.map((job) => {
        const description = job.description ?? "";
        const location = job.location?.display_name ?? null;
        const company = job.company?.display_name ?? "Unknown company";
        return {
          dedupeKey: makeDedupeKey(company, job.title, location),
          title: job.title,
          company,
          location,
          workMode: detectWorkMode(description, location),
          salaryMin: job.salary_min,
          salaryMax: job.salary_max,
          salaryCurrency: job.salary_min ? "INR" : undefined,
          salaryPeriod: job.salary_min ? ("year" as const) : undefined,
          postedAt: job.created ?? null,
          dateUnknown: !job.created,
          source: "adzuna",
          sourceUrl: job.redirect_url,
          applyUrl: job.redirect_url,
          description,
          requiredSkills: extractSkills(description),
          seniority: guessSeniority(job.title),
          roleCategory: classifyRole(job.title),
          mentionsCoverLetter: mentionsCoverLetter(description),
          mentionsScreeningQuestions: mentionsScreeningQuestions(description),
        };
      });
    } catch (err) {
      console.warn("[adzuna] failed:", (err as Error).message);
      return [];
    }
  },
};
