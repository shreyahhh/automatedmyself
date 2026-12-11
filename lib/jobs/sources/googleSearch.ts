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

interface SearchItem {
  title: string;
  link: string;
  snippet?: string;
  displayLink?: string;
}
interface SearchResponse {
  items?: SearchItem[];
}

const RELATIVE_DATE_RE = /^(\d+)\s+(hour|hours|day|days)\s+ago/i;

function parseRelativeDate(snippet: string | undefined): { postedAt: string | null; dateUnknown: boolean } {
  const match = snippet?.match(RELATIVE_DATE_RE);
  if (!match) return { postedAt: null, dateUnknown: true };
  const amount = Number(match[1]);
  const unit = match[2]!.toLowerCase();
  const ms = unit.startsWith("hour") ? amount * 60 * 60 * 1000 : amount * 24 * 60 * 60 * 1000;
  return { postedAt: new Date(Date.now() - ms).toISOString(), dateUnknown: false };
}

/** Google's result titles are often "Job Title - Company | Site Name" — best-effort split, not structured data. */
function splitTitle(raw: string): { title: string; company: string } {
  const parts = raw.split(/\s+[-|]\s+/).map((p) => p.trim());
  if (parts.length >= 2) return { title: parts[0]!, company: parts[1]! };
  return { title: raw.trim(), company: "Unknown company" };
}

/**
 * Enabled only when GOOGLE_SEARCH_API_KEY + GOOGLE_SEARCH_ENGINE_ID are set — Google's official,
 * free Custom Search JSON API (100 queries/day), not scraping Google's search-results pages (which
 * would violate Google's Terms of Service and get the IP blocked — see DECISIONS.md). The Search
 * Engine itself is configured at programmablesearchengine.google.com to search specific job-posting
 * sites, so this app only ever sends a plain keyword query. Search snippets aren't structured job
 * data, so title/company/date are a best-effort parse — same caveat as the HN source.
 */
export const googleSearchSource: JobSource = {
  name: "google-search",

  async fetch(filters: JobFilters): Promise<NormalizedJob[]> {
    if (!config.googleSearchApiKey || !config.googleSearchEngineId) return [];

    try {
      const role = filters.roles[0] ?? "product manager";
      const location = filters.locations.find((l) => !/remote/i.test(l)) ?? "India";
      const q = encodeURIComponent(`${role} jobs ${location}`);
      const url = `https://www.googleapis.com/customsearch/v1?key=${config.googleSearchApiKey}&cx=${config.googleSearchEngineId}&q=${q}&num=10`;
      const data = await cachedFetchJson<SearchResponse>(url, { cacheKey: `google-search:${role}:${location}`, source: "google-search" });
      if (!data?.items) return [];

      return data.items.map((item) => {
        const { title, company } = splitTitle(item.title);
        const description = item.snippet ?? "";
        const { postedAt, dateUnknown } = parseRelativeDate(item.snippet);
        return {
          dedupeKey: makeDedupeKey(company, title, location),
          title,
          company,
          location,
          workMode: detectWorkMode(description, location),
          postedAt,
          dateUnknown,
          source: "google-search",
          sourceUrl: item.link,
          applyUrl: item.link,
          description,
          requiredSkills: extractSkills(description),
          seniority: guessSeniority(title),
          roleCategory: classifyRole(title),
          mentionsCoverLetter: mentionsCoverLetter(description),
          mentionsScreeningQuestions: mentionsScreeningQuestions(description),
        };
      });
    } catch (err) {
      console.warn("[google-search] failed:", (err as Error).message);
      return [];
    }
  },
};
