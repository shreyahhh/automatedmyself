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

interface AshbyJob {
  id: string;
  title: string;
  location?: string;
  isRemote?: boolean;
  descriptionHtml?: string;
  descriptionPlain?: string;
  publishedDate?: string;
  jobUrl?: string;
  applyUrl?: string;
}
interface AshbyResponse {
  jobs: AshbyJob[];
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export const ashbySource: JobSource = {
  name: "ashby",

  async fetch(_filters: JobFilters): Promise<NormalizedJob[]> {
    const companies = companiesFor("ashby");
    const results: NormalizedJob[] = [];

    for (const company of companies) {
      try {
        const data = await cachedFetchJson<AshbyResponse>(
          `https://api.ashbyhq.com/posting-api/job-board/${company.slug}`,
          { cacheKey: `ashby:${company.slug}`, source: "ashby" }
        );
        if (!data?.jobs) continue;

        for (const job of data.jobs) {
          const description = job.descriptionPlain ?? (job.descriptionHtml ? stripHtml(job.descriptionHtml) : "");
          const location = job.location ?? null;
          const workMode = job.isRemote ? "remote" : detectWorkMode(description, location);
          const url = job.jobUrl ?? job.applyUrl ?? "";
          results.push({
            dedupeKey: makeDedupeKey(company.name, job.title, location),
            title: job.title,
            company: company.name,
            location,
            workMode,
            postedAt: job.publishedDate ?? null,
            dateUnknown: !job.publishedDate,
            source: "ashby",
            sourceUrl: url,
            applyUrl: job.applyUrl ?? url,
            description,
            requiredSkills: extractSkills(description),
            seniority: guessSeniority(job.title),
            roleCategory: classifyRole(job.title),
            mentionsCoverLetter: mentionsCoverLetter(description),
            mentionsScreeningQuestions: mentionsScreeningQuestions(description),
          });
        }
      } catch (err) {
        console.warn(`[ashby] ${company.slug} failed:`, (err as Error).message);
      }
    }
    return results;
  },
};
