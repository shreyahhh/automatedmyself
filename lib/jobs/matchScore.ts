import { extractSkills } from "@/lib/jobs/classify";
import type { JobPreferences } from "@/lib/profile";
import type { NormalizedJob } from "./sources/types";
import { personalizationFor, type PreferenceSignals } from "@/lib/jobs/preferenceSignals";

export interface MatchResult {
  score: number;
  matches: string[];
  gaps: string[];
}

export interface MatchInput {
  title: string;
  company: string;
  location: string | null;
  workMode: NormalizedJob["workMode"];
  requiredSkills: string[];
}

/**
 * Deterministic keyword/skill overlap — no LLM involved, as required by the spec. `signals`
 * (optional, from `lib/jobs/preferenceSignals.ts`) layers in a small, explainable adjustment
 * from your own past Interested/Applied/Skipped decisions — still just arithmetic, not a model.
 */
export function computeMatchScore(
  job: MatchInput,
  resumeText: string,
  prefs: JobPreferences,
  signals?: PreferenceSignals
): MatchResult {
  const resumeSkills = new Set(extractSkills(resumeText).map((s) => s.toLowerCase()));
  const jobSkills = job.requiredSkills;

  const overlap = jobSkills.filter((s) => resumeSkills.has(s.toLowerCase()));
  const gapsSkills = jobSkills.filter((s) => !resumeSkills.has(s.toLowerCase()));
  const skillScore = jobSkills.length > 0 ? overlap.length / jobSkills.length : 0.5;

  const roleMatch = prefs.roles.some((r) => job.title.toLowerCase().includes(r.toLowerCase()));
  const roleScore = roleMatch ? 1 : 0.3;

  const wantsRemote = prefs.locations.some((l) => /remote/i.test(l));
  const locationMatch =
    prefs.locations.length === 0 ||
    (wantsRemote && job.workMode === "remote") ||
    (job.location != null && prefs.locations.some((l) => job.location!.toLowerCase().includes(l.toLowerCase())));
  const locationScore = locationMatch ? 1 : 0.4;

  const baseScore = Math.round(100 * (0.6 * skillScore + 0.25 * roleScore + 0.15 * locationScore));
  const personalization = signals ? personalizationFor(job, signals) : { adjustment: 0, positiveReasons: [], negativeReasons: [] };
  const score = baseScore + personalization.adjustment;

  // Personalization reasons lead — they're the most specifically-yours signal, and the rarest,
  // so they shouldn't get crowded out by the always-present generic ones below.
  const matches: string[] = [...personalization.positiveReasons];
  if (overlap.length > 0) matches.push(`Matches on ${overlap.slice(0, 3).join(", ")}`);
  if (roleMatch) matches.push(`Title fits your target roles`);
  if (locationMatch) matches.push(job.workMode === "remote" ? "Remote, matches your preferences" : "Location matches your preferences");

  const gaps: string[] = [...personalization.negativeReasons];
  if (gapsSkills.length > 0) gaps.push(`No resume match for ${gapsSkills.slice(0, 3).join(", ")}`);
  if (!roleMatch) gaps.push("Title isn't in your target role list");
  if (!locationMatch) gaps.push("Location/work mode isn't in your preferences");

  return {
    score: Math.max(0, Math.min(100, score)),
    matches: matches.slice(0, 3),
    gaps: gaps.slice(0, 3),
  };
}
