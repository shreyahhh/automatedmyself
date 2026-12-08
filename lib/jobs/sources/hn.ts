import { cachedFetchJson } from "@/lib/cache/httpCache";
import { classifyRole, detectWorkMode, extractSkills, makeDedupeKey } from "@/lib/jobs/classify";
import type { JobFilters, JobSource, NormalizedJob } from "./types";

interface AlgoliaHit {
  objectID: string;
  title: string;
  created_at: string;
}
interface AlgoliaSearchResponse {
  hits: AlgoliaHit[];
}
interface HnComment {
  id: number;
  author: string | null;
  created_at: string;
  text: string | null;
}
interface HnItem {
  id: number;
  children: HnComment[];
}

function stripHtml(html: string): string {
  return html
    .replace(/<p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .trim();
}

/** HN "Who is hiring" posts are free text, loosely `Company | Role | Location | ...`. Best-effort parse. */
function parseHeader(firstLine: string): { company: string; roleGuess: string } {
  const parts = firstLine.split("|").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { company: parts[0]!.slice(0, 80), roleGuess: parts.slice(1).join(" · ").slice(0, 120) };
  }
  return { company: parts[0]?.slice(0, 80) || "Unknown company", roleGuess: "" };
}

export const hnSource: JobSource = {
  name: "hn",

  async fetch(filters: JobFilters): Promise<NormalizedJob[]> {
    try {
      const search = await cachedFetchJson<AlgoliaSearchResponse>(
        "https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&query=Who%20is%20hiring",
        { cacheKey: "hn:thread-search", source: "hn" }
      );
      const thread = search?.hits?.find((h) => /who is hiring/i.test(h.title));
      if (!thread) return [];

      const item = await cachedFetchJson<HnItem>(`https://hn.algolia.com/api/v1/items/${thread.objectID}`, {
        cacheKey: `hn:thread:${thread.objectID}`,
        source: "hn",
      });
      if (!item?.children) return [];

      const roleWords = filters.roles.map((r) => r.toLowerCase());
      const results: NormalizedJob[] = [];

      for (const comment of item.children) {
        if (!comment.text) continue;
        const text = stripHtml(comment.text);
        const firstLine = text.split("\n")[0] ?? "";
        const { company, roleGuess } = parseHeader(firstLine);
        const title = roleGuess || "Open role (see posting)";
        const haystack = `${title} ${text}`.toLowerCase();
        if (roleWords.length > 0 && !roleWords.some((w) => haystack.includes(w))) continue;

        const url = `https://news.ycombinator.com/item?id=${comment.id}`;
        results.push({
          dedupeKey: makeDedupeKey(company, title, null),
          title,
          company,
          location: null,
          workMode: detectWorkMode(text, null),
          postedAt: comment.created_at,
          dateUnknown: false,
          source: "hn",
          sourceUrl: url,
          applyUrl: url,
          description: text,
          requiredSkills: extractSkills(text),
          roleCategory: classifyRole(title),
          mentionsCoverLetter: false,
          mentionsScreeningQuestions: false,
        });
      }
      return results;
    } catch (err) {
      console.warn("[hn] failed:", (err as Error).message);
      return [];
    }
  },
};
