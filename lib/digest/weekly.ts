import type { getDashboardData } from "@/lib/dashboard/summary";
import { relativeTime, formatIST, nowIso } from "@/lib/time";
import { findPillar } from "@/lib/posts/pillars";

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

export interface Digest {
  subject: string;
  body: string;
}

/** A plain-text weekly summary, built only from what's already in the DB — no LLM call. */
export function buildWeeklyDigest(data: DashboardData): Digest {
  const lines: string[] = [];

  lines.push(`New matches (top ${Math.min(10, data.topNewJobs.length)} by match score, last 24h):`);
  if (data.topNewJobs.length === 0) lines.push("- Nothing new — try Refresh on the Jobs page.");
  for (const j of data.topNewJobs) lines.push(`- ${j.title} at ${j.company} (match ${j.matchScore}) — ${j.applyUrl}`);
  lines.push("");

  lines.push("Applications needing follow-up:");
  if (data.needsFollowUp.length === 0) lines.push("- Nothing overdue — nice.");
  for (const j of data.needsFollowUp) lines.push(`- ${j.title} at ${j.company} — applied ${relativeTime(j.statusUpdatedAt)}`);
  lines.push("");

  lines.push("Top priority emails:");
  if (data.topEmails.length === 0) lines.push("- Nothing new — try Refresh on the Email page.");
  for (const e of data.topEmails.slice(0, 5)) lines.push(`- ${e.subject} (${e.priorityReason})`);
  lines.push("");

  lines.push("Today's calendar:");
  if (data.todaysEvents.length === 0) lines.push("- Nothing on the calendar today.");
  for (const ev of data.todaysEvents) lines.push(`- ${formatIST(ev.start, "HH:mm")} ${ev.title}${ev.isInterview ? " (interview)" : ""}`);
  lines.push("");

  lines.push("Active GitHub projects:");
  if (data.activeProjects.length === 0) lines.push("- No active projects — try Refresh on the Projects page.");
  for (const p of data.activeProjects) lines.push(`- ${p.name} — ${p.completionPct}% complete, last commit ${relativeTime(p.lastCommitAt)}`);
  lines.push("");

  lines.push("Post ideas:");
  if (data.postIdeas.length === 0) lines.push("- No draft ideas yet — try the Post studio.");
  for (const p of data.postIdeas) lines.push(`- [${findPillar(p.pillar)?.label ?? p.pillar}] ${p.content.slice(0, 140)}`);

  return {
    subject: `Command Center digest — ${formatIST(nowIso(), "dd MMM yyyy")}`,
    body: lines.join("\n"),
  };
}
