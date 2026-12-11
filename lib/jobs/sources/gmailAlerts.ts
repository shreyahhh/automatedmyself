import { hasStoredToken } from "@/lib/google/auth";
import { listJobAlertCandidates } from "@/lib/google/gmail";
import {
  classifyRole,
  detectWorkMode,
  extractSkills,
  guessSeniority,
  makeDedupeKey,
  mentionsCoverLetter,
  mentionsScreeningQuestions,
} from "@/lib/jobs/classify";
import type { JobSource, NormalizedJob } from "./types";

/**
 * Pulls job links out of your own job-alert emails (LinkedIn/Naukri/Indeed/Internshala/Shine/Monster) —
 * the Gmail account you already connected for email triage, not a new integration. Skips entirely if
 * Google OAuth hasn't been set up yet (`npm run auth:google`, see SETUP.md). Best-effort parsing, same
 * caveat as the HN source — see `lib/google/gmail.ts`'s `listJobAlertCandidates`.
 */
export const gmailAlertsSource: JobSource = {
  name: "gmail-alerts",

  async fetch(): Promise<NormalizedJob[]> {
    if (!hasStoredToken()) return [];

    try {
      const candidates = await listJobAlertCandidates();
      return candidates.map((c) => {
        const description = c.snippet;
        return {
          dedupeKey: makeDedupeKey(c.company, c.title, null),
          title: c.title,
          company: c.company,
          location: null,
          workMode: detectWorkMode(description, null),
          postedAt: c.postedAt,
          dateUnknown: false,
          source: "gmail-alerts",
          sourceUrl: c.url,
          applyUrl: c.url,
          description,
          requiredSkills: extractSkills(description),
          seniority: guessSeniority(c.title),
          roleCategory: classifyRole(c.title),
          mentionsCoverLetter: mentionsCoverLetter(description),
          mentionsScreeningQuestions: mentionsScreeningQuestions(description),
        };
      });
    } catch (err) {
      console.warn("[gmail-alerts] failed:", (err as Error).message);
      return [];
    }
  },
};
