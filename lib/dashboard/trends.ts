const DAY_MS = 24 * 60 * 60 * 1000;

interface Window {
  startMs: number;
  endMs: number;
}

function weekWindows(referenceMs: number): { thisWeek: Window; lastWeek: Window } {
  const thisWeekStart = referenceMs - 7 * DAY_MS;
  return {
    thisWeek: { startMs: thisWeekStart, endMs: referenceMs },
    lastWeek: { startMs: thisWeekStart - 7 * DAY_MS, endMs: thisWeekStart },
  };
}

function inWindow(iso: string | null, win: Window): boolean {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return t >= win.startMs && t < win.endMs;
}

export interface TrendJob {
  status: string;
  statusUpdatedAt: string | null;
  createdAt: string;
}

export interface TrendEmail {
  linkedJobId: string | null;
  receivedAt: string;
}

export interface WeeklyTrends {
  applicationsThisWeek: number;
  applicationsLastWeek: number;
  repliesThisWeek: number;
  repliesLastWeek: number;
  newJobsThisWeek: number;
  newJobsLastWeek: number;
}

/**
 * "Applications this week" only counts jobs currently sitting in exactly "Applied" status —
 * same documented limitation as computeResponseStats' time-to-first-reply (lib/jobs/analytics.ts):
 * there's no status-history log, so statusUpdatedAt only reflects a job's *current* transition.
 * A job that's since moved to Interviewing/Offer/Rejected no longer has a trustworthy "applied"
 * timestamp. This slightly undercounts rather than guess from an overwritten timestamp.
 */
export function computeWeeklyTrends(jobs: TrendJob[], emails: TrendEmail[], referenceMs: number = Date.now()): WeeklyTrends {
  const { thisWeek, lastWeek } = weekWindows(referenceMs);
  const appliedJobs = jobs.filter((j) => j.status === "Applied");
  const linkedEmails = emails.filter((e) => e.linkedJobId !== null);

  return {
    applicationsThisWeek: appliedJobs.filter((j) => inWindow(j.statusUpdatedAt, thisWeek)).length,
    applicationsLastWeek: appliedJobs.filter((j) => inWindow(j.statusUpdatedAt, lastWeek)).length,
    repliesThisWeek: linkedEmails.filter((e) => inWindow(e.receivedAt, thisWeek)).length,
    repliesLastWeek: linkedEmails.filter((e) => inWindow(e.receivedAt, lastWeek)).length,
    newJobsThisWeek: jobs.filter((j) => inWindow(j.createdAt, thisWeek)).length,
    newJobsLastWeek: jobs.filter((j) => inWindow(j.createdAt, lastWeek)).length,
  };
}

/** Same "Applied"-only caveat as above — the one status where statusUpdatedAt reliably means
 * "when you applied." Returns null when there's no such job yet (nothing to report, not zero). */
export function daysSinceLastApplication(
  jobs: { status: string; statusUpdatedAt: string | null }[],
  referenceMs: number = Date.now()
): number | null {
  const timestamps = jobs.filter((j) => j.status === "Applied" && j.statusUpdatedAt).map((j) => new Date(j.statusUpdatedAt!).getTime());
  if (timestamps.length === 0) return null;
  return Math.floor((referenceMs - Math.max(...timestamps)) / DAY_MS);
}

/** `hourIST` is the hour-of-day (0-23) in the app's own timezone (Asia/Kolkata). */
export function greetingFor(hourIST: number): string {
  if (hourIST >= 5 && hourIST < 12) return "Good morning";
  if (hourIST >= 12 && hourIST < 17) return "Good afternoon";
  if (hourIST >= 17 && hourIST < 21) return "Good evening";
  return "Good night";
}
