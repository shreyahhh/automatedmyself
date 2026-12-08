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

interface LeverPosting {
  id: string;
  text: string;
  categories?: { location?: string; commitment?: string; team?: string };
  createdAt?: number;
  hostedUrl: string;
  applyUrl?: string;
  descriptionPlain?: string;
  description?: string;
  lists?: { text?: string; content?: string }[];
}

export const leverSource: JobSource = {
  name: "lever",

  async fetch(_filters: JobFilters): Promise<NormalizedJob[]> {
    const companies = companiesFor("lever");
    const results: NormalizedJob[] = [];

    for (const company of companies) {
      try {
        const data = await cachedFetchJson<LeverPosting[]>(
          `https://api.lever.co/v0/postings/${company.slug}?mode=json`,
          { cacheKey: `lever:${company.slug}`, source: "lever" }
        );
        if (!data) continue;

        for (const job of data) {
          const extra = (job.lists ?? []).map((l) => `${l.text ?? ""} ${l.content ?? ""}`).join(" ");
          const description = `${job.descriptionPlain ?? job.description ?? ""} ${extra}`.trim();
          const location = job.categories?.location ?? null;
          results.push({
            dedupeKey: makeDedupeKey(company.name, job.text, location),
            title: job.text,
            company: company.name,
            location,
            workMode: detectWorkMode(description, location),
            postedAt: job.createdAt ? new Date(job.createdAt).toISOString() : null,
            dateUnknown: !job.createdAt,
            source: "lever",
            sourceUrl: job.hostedUrl,
            applyUrl: job.applyUrl ?? job.hostedUrl,
            description,
            requiredSkills: extractSkills(description),
            seniority: guessSeniority(job.text),
            roleCategory: classifyRole(job.text),
            mentionsCoverLetter: mentionsCoverLetter(description),
            mentionsScreeningQuestions: mentionsScreeningQuestions(description),
          });
        }
      } catch (err) {
        console.warn(`[lever] ${company.slug} failed:`, (err as Error).message);
      }
    }
    return results;
  },
};
