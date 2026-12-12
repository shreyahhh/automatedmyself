import { cachedFetchJson } from "@/lib/cache/httpCache";
import { config } from "@/lib/config";
import type { SalaryEstimate } from "./salary";

interface SearchItem {
  title: string;
  snippet?: string;
}
interface SearchResponse {
  items?: SearchItem[];
}

const THIRTY_DAYS_MS = 1000 * 60 * 60 * 24 * 30;

// Matches "10-15 LPA", "₹12 LPA", "Rs. 8 to 12 lakhs", etc. Bounded 1-500 to reject
// obviously-wrong matches (years, phone numbers) that happen to sit near the word "LPA"
// in an unrelated sentence — search snippets are free text, not structured data.
const LPA_RANGE = /(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:\.\d+)?)\s*(?:-|to|–)?\s*(\d{1,3}(?:\.\d+)?)?\s*(?:lpa|lakhs?\s*(?:per annum)?)/gi;

interface SalaryPair {
  min: number;
  max: number;
}

export function parseLpaPairs(text: string): SalaryPair[] {
  const pairs: SalaryPair[] = [];
  for (const m of text.matchAll(LPA_RANGE)) {
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (Number.isNaN(a) || Number.isNaN(b) || a <= 0 || a > 500 || b <= 0 || b > 500) continue;
    pairs.push({ min: Math.min(a, b), max: Math.max(a, b) });
  }
  return pairs;
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * Live, company-specific salary estimate via Google's Custom Search API — only runs when
 * GOOGLE_SEARCH_API_KEY + GOOGLE_SEARCH_ENGINE_ID are set (same gate as the google-search job
 * source) and mock mode is off. Returns null on any failure, no key, or no parseable figures in
 * the results — the caller falls back to the comparable-jobs/baseline estimate either way, so
 * this never blocks a job from getting *some* salary estimate.
 *
 * Search snippets are free text, not structured salary data, so this is a best-effort parse —
 * same caveat tier as the Gmail job-alerts and google-search job sources elsewhere in this app.
 * Cached for 30 days per company+title: salary ranges don't meaningfully change day to day, and
 * this keeps a long job list from burning through the API's 100-queries/day free tier.
 */
export async function fetchLiveSalaryEstimate(opts: { company: string; title: string }): Promise<SalaryEstimate | null> {
  if (!config.googleSearchApiKey || !config.googleSearchEngineId) return null;

  try {
    const q = encodeURIComponent(`${opts.company} ${opts.title} salary India LPA`);
    const url = `https://www.googleapis.com/customsearch/v1?key=${config.googleSearchApiKey}&cx=${config.googleSearchEngineId}&q=${q}&num=10`;
    const cacheKey = `salary-lookup:${opts.company.toLowerCase().trim()}|${opts.title.toLowerCase().trim()}`;
    const data = await cachedFetchJson<SearchResponse>(url, { cacheKey, source: "salary-lookup", ttlMs: THIRTY_DAYS_MS });
    if (!data?.items?.length) return null;

    const pairs = data.items.flatMap((item) => parseLpaPairs(`${item.title} ${item.snippet ?? ""}`));
    if (pairs.length === 0) return null;

    const minLpa = Math.round(median(pairs.map((p) => p.min)) * 10) / 10;
    const maxLpa = Math.round(median(pairs.map((p) => p.max)) * 10) / 10;

    return {
      minLpa,
      maxLpa,
      reason: `Estimated from live Google search results for "${opts.company} — ${opts.title}" (median of ${pairs.length} figure(s) found, not from the job description).`,
    };
  } catch (err) {
    console.warn("[salary-lookup] failed:", (err as Error).message);
    return null;
  }
}
