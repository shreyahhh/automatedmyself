import { isWithinHours } from "@/lib/time";
import { loadFxRates, toInrLpa } from "@/lib/jobs/salary";
import type { JobPreferences } from "@/lib/profile";

export interface FilterableJob {
  title: string;
  company: string;
  location: string | null;
  /** WorkMode, but typed loosely so DB rows (plain `string` columns) satisfy this without casting. */
  workMode: string;
  postedAt: string | null;
  dateUnknown: boolean;
  description: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  salaryEstimatedMinLpa: number | null;
  salaryEstimatedMaxLpa: number | null;
}

export const POSTED_WINDOW_ANY = -1;

function normalize(s: string): string {
  return s.toLowerCase().trim();
}

function locationMatches(job: FilterableJob, locations: string[]): boolean {
  if (locations.length === 0) return true;
  const wantsRemote = locations.some((l) => /remote/i.test(l));
  if (wantsRemote && job.workMode === "remote") return true;
  if (!job.location) return false;
  const loc = normalize(job.location);
  return locations.some((l) => loc.includes(normalize(l)) || normalize(l).includes(loc));
}

function workModeMatches(job: FilterableJob, modes: string[]): boolean {
  if (modes.length === 0) return true;
  if (job.workMode === "unknown") return true; // don't drop ambiguous postings
  return modes.includes(job.workMode);
}

function keywordHit(job: FilterableJob, keywords: string[]): boolean {
  if (keywords.length === 0) return false;
  const haystack = normalize(`${job.title} ${job.description}`);
  return keywords.some((k) => haystack.includes(normalize(k)));
}

function roleMatches(job: FilterableJob, roles: string[]): boolean {
  if (roles.length === 0) return true;
  const title = normalize(job.title);
  return roles.some((r) => title.includes(normalize(r)));
}

/** INR LPA value for this job if we have one at all (listed, converted, or estimated), else null. */
export function effectiveLpa(job: FilterableJob): { min: number; max: number } | null {
  if (job.salaryMin != null) {
    const rates = loadFxRates();
    const min = toInrLpa(job.salaryMin, job.salaryCurrency ?? "INR", rates);
    const max = job.salaryMax != null ? toInrLpa(job.salaryMax, job.salaryCurrency ?? "INR", rates) : min;
    return { min, max };
  }
  if (job.salaryEstimatedMinLpa != null && job.salaryEstimatedMaxLpa != null) {
    return { min: job.salaryEstimatedMinLpa, max: job.salaryEstimatedMaxLpa };
  }
  return null;
}

function salaryMatches(job: FilterableJob, salaryLpa: JobPreferences["salary_lpa"]): boolean {
  if (salaryLpa.min == null && salaryLpa.max == null) return true;
  const lpa = effectiveLpa(job);
  if (!lpa) return true; // don't exclude jobs we simply have no salary signal for
  if (salaryLpa.min != null && lpa.max < salaryLpa.min) return false;
  if (salaryLpa.max != null && lpa.min > salaryLpa.max) return false;
  return true;
}

export interface FilterOptions {
  postedWithinHours: number; // POSTED_WINDOW_ANY means "any"
  roles: string[];
  excludeKeywords: string[];
  locations: string[];
  workModes: string[];
  salaryLpa: JobPreferences["salary_lpa"];
  companiesBlock: string[];
}

export function matchesFilters(job: FilterableJob, opts: FilterOptions, now: Date = new Date()): boolean {
  if (opts.companiesBlock.some((c) => normalize(c) === normalize(job.company))) return false;

  if (opts.postedWithinHours !== POSTED_WINDOW_ANY) {
    if (job.dateUnknown) return false;
    if (!isWithinHours(job.postedAt, opts.postedWithinHours, now)) return false;
  }

  if (!roleMatches(job, opts.roles)) return false;
  if (keywordHit(job, opts.excludeKeywords)) return false;
  if (!locationMatches(job, opts.locations)) return false;
  if (!workModeMatches(job, opts.workModes)) return false;
  if (!salaryMatches(job, opts.salaryLpa)) return false;

  return true;
}

export function filterJobs<T extends FilterableJob>(jobs: T[], opts: FilterOptions, now: Date = new Date()): T[] {
  return jobs.filter((job) => matchesFilters(job, opts, now));
}

export function preferencesToFilterOptions(prefs: JobPreferences): FilterOptions {
  return {
    postedWithinHours: prefs.posted_within_hours,
    roles: prefs.roles,
    excludeKeywords: prefs.exclude_keywords,
    locations: prefs.locations,
    workModes: prefs.work_modes,
    salaryLpa: prefs.salary_lpa,
    companiesBlock: prefs.companies_block,
  };
}
