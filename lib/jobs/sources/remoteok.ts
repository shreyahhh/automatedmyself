import { cachedFetchJson } from "@/lib/cache/httpCache";
import {
  classifyRole,
  extractSkills,
  guessSeniority,
  makeDedupeKey,
  mentionsCoverLetter,
  mentionsScreeningQuestions,
} from "@/lib/jobs/classify";
import type { JobFilters, JobSource, NormalizedJob } from "./types";

interface RemoteOkJob {
  id?: string;
  company?: string;
  position?: string;
  tags?: string[];
  location?: string;
  date?: string;
  description?: string;
  url?: string;
  apply_url?: string;
  salary_min?: number;
  salary_max?: number;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

export const remoteOkSource: JobSource = {
  name: "remoteok",

  async fetch(filters: JobFilters): Promise<NormalizedJob[]> {
    try {
      const data = await cachedFetchJson<RemoteOkJob[]>("https://remoteok.com/api", {
        cacheKey: "remoteok:all",
        source: "remoteok",
      });
      if (!data) return [];

      const roleWords = filters.roles.map((r) => r.toLowerCase());
      return data
        .filter((job): job is Required<Pick<RemoteOkJob, "id" | "position" | "company">> & RemoteOkJob =>
          Boolean(job.id && job.position && job.company)
        )
        .filter((job) => roleWords.length === 0 || roleWords.some((w) => job.position.toLowerCase().includes(w)))
        .map((job) => {
          const description = job.description ? stripHtml(job.description) : "";
          const url = job.url ?? job.apply_url ?? `https://remoteok.com/remote-jobs/${job.id}`;
          return {
            dedupeKey: makeDedupeKey(job.company, job.position, job.location ?? null),
            title: job.position,
            company: job.company,
            location: job.location ?? null,
            workMode: "remote" as const,
            salaryMin: job.salary_min,
            salaryMax: job.salary_max,
            salaryCurrency: job.salary_min ? "USD" : undefined,
            salaryPeriod: job.salary_min ? ("year" as const) : undefined,
            postedAt: job.date ?? null,
            dateUnknown: !job.date,
            source: "remoteok",
            sourceUrl: url,
            applyUrl: url,
            description,
            requiredSkills: Array.from(new Set([...(job.tags ?? []), ...extractSkills(description)])),
            seniority: guessSeniority(job.position),
            roleCategory: classifyRole(job.position),
            mentionsCoverLetter: mentionsCoverLetter(description),
            mentionsScreeningQuestions: mentionsScreeningQuestions(description),
          };
        });
    } catch (err) {
      console.warn("[remoteok] failed:", (err as Error).message);
      return [];
    }
  },
};
