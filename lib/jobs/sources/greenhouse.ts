import { cachedFetchJson } from "@/lib/cache/httpCache";
import { companiesFor } from "@/lib/jobs/companies";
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

interface GreenhouseJob {
  id: number;
  title: string;
  location?: { name?: string };
  absolute_url: string;
  content?: string;
  updated_at?: string;
}
interface GreenhouseResponse {
  jobs: GreenhouseJob[];
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export const greenhouseSource: JobSource = {
  name: "greenhouse",

  async fetch(_filters: JobFilters): Promise<NormalizedJob[]> {
    const companies = companiesFor("greenhouse");
    const results: NormalizedJob[] = [];

    for (const company of companies) {
      try {
        const data = await cachedFetchJson<GreenhouseResponse>(
          `https://boards-api.greenhouse.io/v1/boards/${company.slug}/jobs?content=true`,
          { cacheKey: `greenhouse:${company.slug}`, source: "greenhouse" }
        );
        if (!data?.jobs) continue;

        for (const job of data.jobs) {
          const description = job.content ? stripHtml(job.content) : "";
          const location = job.location?.name ?? null;
          results.push({
            dedupeKey: makeDedupeKey(company.name, job.title, location),
            title: job.title,
            company: company.name,
            location,
            workMode: detectWorkMode(description, location),
            postedAt: job.updated_at ?? null,
            dateUnknown: !job.updated_at,
            source: "greenhouse",
            sourceUrl: job.absolute_url,
            applyUrl: job.absolute_url,
            description,
            requiredSkills: extractSkills(description),
            seniority: guessSeniority(job.title),
            roleCategory: classifyRole(job.title),
            mentionsCoverLetter: mentionsCoverLetter(description),
            mentionsScreeningQuestions: mentionsScreeningQuestions(description),
          });
        }
      } catch (err) {
        console.warn(`[greenhouse] ${company.slug} failed:`, (err as Error).message);
      }
    }
    return results;
  },
};
