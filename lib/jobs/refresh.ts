import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { jobs } from "@/lib/db/schema";
import { getSettings } from "@/lib/settings";
import { getJobPreferences, getResume, type JobPreferences } from "@/lib/profile";
import { nowIso } from "@/lib/time";
import { dedupeJobs } from "@/lib/jobs/dedupe";
import { computeMatchScore } from "@/lib/jobs/matchScore";
import { cityTierFor, experienceBandFor, estimateFromBaseline, estimateFromComparables } from "@/lib/jobs/salary";
import { buildComparablesByGroup, type ComparablesByGroup } from "@/lib/jobs/comparables";
import { aggregatePreferenceSignals, type PreferenceSignals } from "@/lib/jobs/preferenceSignals";
import { greenhouseSource } from "./sources/greenhouse";
import { leverSource } from "./sources/lever";
import { ashbySource } from "./sources/ashby";
import { remotiveSource } from "./sources/remotive";
import { remoteOkSource } from "./sources/remoteok";
import { hnSource } from "./sources/hn";
import { adzunaSource } from "./sources/adzuna";
import { joobleSource } from "./sources/jooble";
import { careerjetSource } from "./sources/careerjet";
import { googleSearchSource } from "./sources/googleSearch";
import { gmailAlertsSource } from "./sources/gmailAlerts";
import { mockJobSource } from "./sources/mock";
import type { JobSource, NormalizedJob, RoleCategory } from "./sources/types";

const LIVE_SOURCES: JobSource[] = [
  greenhouseSource,
  leverSource,
  ashbySource,
  remotiveSource,
  remoteOkSource,
  hnSource,
  adzunaSource,
  joobleSource,
  careerjetSource,
  googleSearchSource,
  gmailAlertsSource,
];

function seniorityToYearsGuess(seniority: string | undefined): number | null {
  switch (seniority) {
    case "Intern":
    case "Junior/Associate":
      return 0.5;
    case "Senior":
    case "Lead":
    case "Staff":
    case "Principal":
      return 5;
    default:
      return null;
  }
}

export interface RefreshResult {
  fetched: number;
  deduped: number;
  upserted: number;
  sourceErrors: string[];
}

export async function refreshJobs(): Promise<RefreshResult> {
  const settings = await getSettings();
  const prefs = getJobPreferences();
  const resumeText = await getResume();

  const sources = settings.mockMode ? [mockJobSource] : LIVE_SOURCES;
  const sourceErrors: string[] = [];

  const fetchFilters = { postedWithinHours: prefs.posted_within_hours, roles: prefs.roles, locations: prefs.locations };
  const all = (
    await Promise.all(
      sources.map(async (s) => {
        try {
          return await s.fetch(fetchFilters);
        } catch (err) {
          sourceErrors.push(`${s.name}: ${(err as Error).message}`);
          return [];
        }
      })
    )
  ).flat();

  const deduped = dedupeJobs(all);
  const comparablesByGroup = await buildComparablesByGroup();
  const signals = await buildPreferenceSignals();

  let upserted = 0;
  for (const job of deduped) {
    await upsertJob(job, prefs, resumeText, comparablesByGroup, signals);
    upserted += 1;
  }

  // Filtering (posted window, roles, locations, salary, etc.) happens at read time in
  // GET /api/jobs, not here — every fetched/deduped job is stored so filters stay editable
  // without re-fetching.
  return { fetched: all.length, deduped: deduped.length, upserted, sourceErrors };
}

/** Jobs you've already made a call on, aggregated once per refresh (not once per job). */
export async function buildPreferenceSignals(): Promise<PreferenceSignals> {
  const rows = await db.select({ status: jobs.status, requiredSkills: jobs.requiredSkills, company: jobs.company }).from(jobs);
  return aggregatePreferenceSignals(rows);
}

/** Shared by the bulk refresh above and the single-job manual-import flow. */
export async function upsertJob(
  job: NormalizedJob & { sources?: { name: string; url: string }[] },
  prefs: JobPreferences,
  resumeText: string,
  comparablesByGroup: ComparablesByGroup,
  signals: PreferenceSignals
): Promise<string> {
  const tier = cityTierFor(job.location, job.workMode);
  const roleCategory: RoleCategory = job.roleCategory ?? "Other";

  let isSalaryEstimated = false;
  let salaryEstimatedMinLpa: number | null = null;
  let salaryEstimatedMaxLpa: number | null = null;
  let salaryEstimationReason: string | null = null;

  if (job.salaryMin == null) {
    isSalaryEstimated = true;
    const band = experienceBandFor(seniorityToYearsGuess(job.seniority));
    const comparables = comparablesByGroup.get(`${roleCategory}|${tier}`) ?? [];
    const estimate = estimateFromComparables(comparables) ?? estimateFromBaseline(roleCategory, tier, band);
    salaryEstimatedMinLpa = estimate.minLpa;
    salaryEstimatedMaxLpa = estimate.maxLpa;
    salaryEstimationReason = estimate.reason;
  }

  const match = computeMatchScore(job, resumeText, prefs, signals);

  const [existing] = await db.select().from(jobs).where(eq(jobs.dedupeKey, job.dedupeKey)).limit(1);
  const now = nowIso();

  const row = {
    dedupeKey: job.dedupeKey,
    title: job.title,
    company: job.company,
    location: job.location,
    workMode: job.workMode,
    salaryMin: job.salaryMin ?? null,
    salaryMax: job.salaryMax ?? null,
    salaryCurrency: job.salaryCurrency ?? null,
    salaryPeriod: job.salaryPeriod ?? null,
    isSalaryEstimated,
    salaryEstimatedMinLpa,
    salaryEstimatedMaxLpa,
    salaryEstimationReason,
    postedAt: job.postedAt,
    dateUnknown: job.dateUnknown,
    sources: job.sources ?? [{ name: job.source, url: job.sourceUrl }],
    applyUrl: job.applyUrl,
    description: job.description,
    requiredSkills: job.requiredSkills,
    seniority: job.seniority ?? null,
    roleCategory,
    mentionsCoverLetter: job.mentionsCoverLetter,
    mentionsScreeningQuestions: job.mentionsScreeningQuestions,
    matchScore: match.score,
    matchReasons: { matches: match.matches, gaps: match.gaps },
    updatedAt: now,
  };

  if (existing) {
    await db
      .update(jobs)
      .set(row) // status/statusUpdatedAt intentionally untouched — refresh never overwrites your pipeline state
      .where(eq(jobs.id, existing.id));
    return existing.id;
  }

  const id = randomUUID();
  await db.insert(jobs).values({
    id,
    ...row,
    status: "New",
    statusUpdatedAt: now,
    createdAt: now,
  });
  return id;
}
