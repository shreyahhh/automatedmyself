import { parseFromHeader } from "@/lib/email/priority";
import { classifyRole, makeDedupeKey } from "@/lib/jobs/classify";
import type { NormalizedJob } from "@/lib/jobs/sources/types";

const GENERIC_SENDER = /^(careers?|recruiting( team)?|talent( acquisition)?|hr( team)?|hiring( team)?|jobs?|no-?reply|notifications?|team)$/i;
const SENDER_SUFFIX_WORDS = /\b(careers?|recruiting( team)?|talent acquisition( team)?|hiring team|hr team)\b/gi;

function companyFromSender(displayName: string): string | null {
  if (displayName.includes("@")) return null; // no real display name, just a bare email address
  const cleaned = displayName.replace(SENDER_SUFFIX_WORDS, "").replace(/\s{2,}/g, " ").trim();
  if (cleaned && !GENERIC_SENDER.test(cleaned)) return cleaned;
  return null;
}

/** Case-insensitive regex + an `[A-Z]`-starting capture group is a trap: the `i` flag makes
 * `[A-Z]` match lowercase too, so it'll happily capture "the backend engineer" starting from a
 * lowercase word. Instead capture loosely under `i`, then validate the result actually starts
 * with a capital letter afterward, with a plain (non-`i`) check. */
function startsCapitalized(s: string | undefined): s is string {
  return Boolean(s && /^[A-Z]/.test(s));
}

function companyFromText(text: string): string | null {
  const m = text.match(/(?:application (?:to|for|at)|applying (?:to|for|at))\s+([\w&.,'\- ]{1,50}?)(?=\s+(?:has|was|is|for|!|\.|,)|$)/i);
  const candidate = m?.[1]?.trim();
  return startsCapitalized(candidate) ? candidate : null;
}

function titleFromText(text: string): string | null {
  const m =
    text.match(/for the (?:role|position) of\s+([\w\s\-/]{2,60}?)(?=\s+(?:at|has|was|!|\.|,)|$)/i) ??
    text.match(/applying (?:to|for) (?:the )?([\w\s\-/]{2,60}?)\s+(?:position|role)\b/i) ??
    text.match(/\bfor\s+([\w\s\-/]{2,60}?)\s+(?:position|role)\b/i);
  const candidate = m?.[1]?.trim();
  return startsCapitalized(candidate) ? candidate : null;
}

export interface ExtractedJobApplication {
  company: string;
  title: string;
}

/**
 * Best-effort extraction only — application-confirmation emails are short and unstructured,
 * so this can and will miss or mis-split some senders (same caveat tier as the Gmail job-alerts
 * and Google-search job sources elsewhere in this app). Returns null rather than guessing when
 * the sender name is too generic ("Careers", "no-reply") and the body gives no company either —
 * better to not auto-create a job than to create one with a wrong or empty company name.
 */
export function extractJobFromApplicationEmail(subject: string, snippet: string, fromAddr: string): ExtractedJobApplication | null {
  const { name } = parseFromHeader(fromAddr);
  const text = `${subject} ${snippet}`;

  const company = companyFromSender(name) ?? companyFromText(text);
  if (!company) return null;

  const title = titleFromText(text) ?? "Role unspecified (from email)";
  return { company, title };
}

/** Builds a NormalizedJob-shaped object so this can flow through the same upsertJob() as every other source. */
export function jobFromExtractedApplication(extracted: ExtractedJobApplication): NormalizedJob {
  return {
    dedupeKey: makeDedupeKey(extracted.company, extracted.title, null),
    title: extracted.title,
    company: extracted.company,
    location: null,
    workMode: "unknown",
    postedAt: null,
    dateUnknown: true,
    source: "email",
    sourceUrl: "",
    applyUrl: "",
    description: "Created automatically from a job-application confirmation email — no job description available. Edit manually if details are missing or wrong.",
    requiredSkills: [],
    roleCategory: classifyRole(extracted.title),
    mentionsCoverLetter: false,
    mentionsScreeningQuestions: false,
  };
}
