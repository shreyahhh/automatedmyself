export type ActivityStatus = "Active" | "Slowing" | "Dormant" | "Archived";

export function computeActivityStatus(lastCommitAt: string | null, archived: boolean): ActivityStatus {
  if (archived) return "Archived";
  if (!lastCommitAt) return "Dormant";
  const days = (Date.now() - new Date(lastCommitAt).getTime()) / (1000 * 60 * 60 * 24);
  if (days <= 14) return "Active";
  if (days <= 60) return "Slowing";
  return "Dormant";
}
