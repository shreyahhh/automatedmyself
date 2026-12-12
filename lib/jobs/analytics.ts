export const PIPELINE_STATUSES = ["New", "Interested", "Applied", "Interviewing", "Offer", "Rejected", "Skipped"] as const;

export interface FunnelJob {
  status: string;
}

export interface FunnelStage {
  status: string;
  count: number;
}

export function computeFunnel(allJobs: FunnelJob[]): FunnelStage[] {
  return PIPELINE_STATUSES.map((status) => ({ status, count: allJobs.filter((j) => j.status === status).length }));
}

export interface ResponseStatsJob {
  id: string;
  status: string;
  statusUpdatedAt: string | null;
}

export interface ResponseStatsEmail {
  linkedJobId: string | null;
  receivedAt: string;
}

export interface ResponseStats {
  respondedCount: number;
  totalApplied: number;
  responseRate: number; // 0–1, 0 when totalApplied is 0
  medianDaysToFirstReply: number | null; // null when there's no data for it
}

// A job's `statusUpdatedAt` only reflects its *current* status transition, not every one it's
// passed through (there's no status-history log) — so "time to first reply" is only trustworthy
// for jobs still sitting in Applied, where that timestamp IS the applied date. Jobs that have
// since moved to Interviewing/Offer/Rejected still count toward the response rate (we only need
// "did any email ever link to this job" for that), just not toward the reply-lag median.
const RESPONSE_ELIGIBLE_STATUSES = new Set(["Applied", "Interviewing", "Offer", "Rejected"]);

function median(sorted: number[]): number | null {
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

export function computeResponseStats(allJobs: ResponseStatsJob[], allEmails: ResponseStatsEmail[]): ResponseStats {
  const eligible = allJobs.filter((j) => RESPONSE_ELIGIBLE_STATUSES.has(j.status));
  let responded = 0;
  const replyLagDays: number[] = [];

  for (const job of eligible) {
    const linked = allEmails.filter((e) => e.linkedJobId === job.id);
    if (linked.length > 0) responded += 1;

    if (job.status === "Applied" && job.statusUpdatedAt) {
      const appliedAt = new Date(job.statusUpdatedAt).getTime();
      const firstReplyAt = linked
        .map((e) => new Date(e.receivedAt).getTime())
        .filter((t) => t >= appliedAt)
        .sort((a, b) => a - b)[0];
      if (firstReplyAt != null) replyLagDays.push((firstReplyAt - appliedAt) / (1000 * 60 * 60 * 24));
    }
  }

  return {
    respondedCount: responded,
    totalApplied: eligible.length,
    responseRate: eligible.length === 0 ? 0 : responded / eligible.length,
    medianDaysToFirstReply: median(replyLagDays.sort((a, b) => a - b)),
  };
}

export interface GroupedResponseStats {
  group: string;
  respondedCount: number;
  totalApplied: number;
  responseRate: number;
}

/**
 * Same eligibility/response logic as computeResponseStats, but broken out per group (job source,
 * role category, etc.) instead of one aggregate number — "where should I actually spend effort"
 * needs the breakdown. `groupKeysFor` returns every group a job belongs to; a job can belong to
 * more than one (e.g. seen via both Greenhouse and LinkedIn), so per-group totals can sum to more
 * than the overall total on purpose. Sorted by sample size, largest first, since a response rate
 * from one or two jobs is barely a signal — the caller should weigh that when displaying it.
 */
export function computeGroupedResponseStats<J extends ResponseStatsJob>(
  allJobs: J[],
  allEmails: ResponseStatsEmail[],
  groupKeysFor: (job: J) => string[]
): GroupedResponseStats[] {
  const eligible = allJobs.filter((j) => RESPONSE_ELIGIBLE_STATUSES.has(j.status));
  const byGroup = new Map<string, { responded: number; total: number }>();

  for (const job of eligible) {
    const linked = allEmails.some((e) => e.linkedJobId === job.id);
    for (const key of groupKeysFor(job)) {
      const bucket = byGroup.get(key) ?? { responded: 0, total: 0 };
      bucket.total += 1;
      if (linked) bucket.responded += 1;
      byGroup.set(key, bucket);
    }
  }

  return Array.from(byGroup.entries())
    .map(([group, { responded, total }]) => ({
      group,
      respondedCount: responded,
      totalApplied: total,
      responseRate: total === 0 ? 0 : responded / total,
    }))
    .sort((a, b) => b.totalApplied - a.totalApplied);
}
