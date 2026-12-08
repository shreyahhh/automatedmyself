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

interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  candidate_required_location?: string;
  publication_date?: string;
  salary?: string;
  description: string;
  tags?: string[];
}
interface RemotiveResponse {
  jobs: RemotiveJob[];
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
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

export const remotiveSource: JobSource = {
  name: "remotive",

  async fetch(filters: JobFilters): Promise<NormalizedJob[]> {
    try {
      const data = await cachedFetchJson<RemotiveResponse>("https://remotive.com/api/remote-jobs", {
        cacheKey: "remotive:all",
        source: "remotive",
      });
      if (!data?.jobs) return [];

      const roleWords = filters.roles.map((r) => r.toLowerCase());
      return data.jobs
        .filter((job) => roleWords.length === 0 || roleWords.some((w) => job.title.toLowerCase().includes(w)))
        .map((job) => {
          const description = stripHtml(job.description);
          const salary = parseSalary(job.salary);
          return {
            dedupeKey: makeDedupeKey(job.company_name, job.title, job.candidate_required_location ?? null),
            title: job.title,
            company: job.company_name,
            location: job.candidate_required_location ?? null,
            workMode: "remote" as const,
            salaryMin: salary.min,
            salaryMax: salary.max,
            salaryCurrency: salary.currency,
            salaryPeriod: salary.min ? ("year" as const) : undefined,
            postedAt: job.publication_date ?? null,
            dateUnknown: !job.publication_date,
            source: "remotive",
            sourceUrl: job.url,
            applyUrl: job.url,
            description,
            requiredSkills: Array.from(new Set([...(job.tags ?? []), ...extractSkills(description)])),
            seniority: guessSeniority(job.title),
            roleCategory: classifyRole(job.title),
            mentionsCoverLetter: mentionsCoverLetter(description),
            mentionsScreeningQuestions: mentionsScreeningQuestions(description),
          };
        });
    } catch (err) {
      console.warn("[remotive] failed:", (err as Error).message);
      return [];
    }
  },
};
