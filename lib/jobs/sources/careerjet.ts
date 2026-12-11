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

interface CareerjetJob {
  title: string;
  company?: string;
  locations?: string;
  description?: string;
  url: string;
  date?: string;
  salary?: string;
  salary_currency_code?: string;
  salary_min?: number;
  salary_max?: number;
}
interface CareerjetResponse {
  type?: string;
  hits?: number;
  jobs?: CareerjetJob[];
}

/**
 * Enabled only when CAREERJET_AFFID is set — free affiliate key for personal/non-commercial
 * projects at careerjet.com/partners. Same legitimate-aggregator rationale as Jooble: covers
 * many Indian job-portal listings through Careerjet's own agreements, not direct scraping.
 * Built against Careerjet's documented GET /v4/query shape — unverified end-to-end (no key
 * existed to test against), same caveat as the Adzuna/Jooble sources. `user_ip`/`user_agent`
 * are required by the API but meant for an end visitor viewing results on a website; since this
 * runs as a personal backend job, placeholder values are sent.
 */
export const careerjetSource: JobSource = {
  name: "careerjet",

  async fetch(filters: JobFilters): Promise<NormalizedJob[]> {
    if (!config.careerjetAffid) return [];

    try {
      const keywords = filters.roles[0] ?? "product manager";
      const location = filters.locations.find((l) => !/remote/i.test(l)) ?? "India";
      const params = new URLSearchParams({
        affid: config.careerjetAffid,
        keywords,
        location,
        page: "1",
        pagesize: "50",
        user_ip: "127.0.0.1",
        user_agent: "command-center/0.1 (+personal job search dashboard)",
        url: "https://jobspipe.invalid/results",
      });
      const data = await cachedFetchJson<CareerjetResponse>(`https://search.api.careerjet.net/v4/query?${params}`, {
        cacheKey: `careerjet:${keywords}:${location}`,
        source: "careerjet",
      });
      if (!data?.jobs) return [];

      return data.jobs.map((job) => {
        const description = job.description ?? "";
        const location = job.locations ?? null;
        const company = job.company ?? "Unknown company";
        return {
          dedupeKey: makeDedupeKey(company, job.title, location),
          title: job.title,
          company,
          location,
          workMode: detectWorkMode(description, location),
          salaryMin: job.salary_min,
          salaryMax: job.salary_max,
          salaryCurrency: job.salary_currency_code,
          salaryPeriod: job.salary_min ? ("year" as const) : undefined,
          postedAt: job.date ?? null,
          dateUnknown: !job.date,
          source: "careerjet",
          sourceUrl: job.url,
          applyUrl: job.url,
          description,
          requiredSkills: extractSkills(description),
          seniority: guessSeniority(job.title),
          roleCategory: classifyRole(job.title),
          mentionsCoverLetter: mentionsCoverLetter(description),
          mentionsScreeningQuestions: mentionsScreeningQuestions(description),
        };
      });
    } catch (err) {
      console.warn("[careerjet] failed:", (err as Error).message);
      return [];
    }
  },
};
