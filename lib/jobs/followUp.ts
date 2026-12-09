import { hoursSince } from "@/lib/time";

export const FOLLOW_UP_DAYS = 7;

export interface FollowUpJob {
  id: string;
  status: string;
  statusUpdatedAt: string | null;
}

export interface FollowUpEmail {
  linkedJobId: string | null;
  receivedAt: string;
}

/** Applied 7+ days ago with no reply received since — the dashboard and Jobs table both flag this. */
export function isFollowUpDue(job: FollowUpJob, emails: FollowUpEmail[]): boolean {
  if (job.status !== "Applied") return false;
  if (!job.statusUpdatedAt || hoursSince(job.statusUpdatedAt) < FOLLOW_UP_DAYS * 24) return false;
  const repliedSince = emails.some(
    (e) => e.linkedJobId === job.id && new Date(e.receivedAt).getTime() > new Date(job.statusUpdatedAt!).getTime()
  );
  return !repliedSince;
}
