import { db } from "@/lib/db/client";
import { jobs, emails, calendarEvents, projects, posts } from "@/lib/db/schema";
import { getActiveFilters } from "@/lib/jobs/activeFilters";
import { filterJobs, preferencesToFilterOptions } from "@/lib/jobs/filters";
import { isFollowUpDue } from "@/lib/jobs/followUp";
import { formatIST, relativeTime } from "@/lib/time";
import { getProfile } from "@/lib/profile";
import { computeWeeklyTrends, daysSinceLastApplication, greetingFor } from "@/lib/dashboard/trends";

export interface AttentionItem {
  id: string;
  kind: "interview" | "followup" | "event" | "email";
  title: string;
  meta: string;
  href?: string;
  badge?: { label: string; variant: "warning" | "outline" | "success" };
}

/**
 * One ranked feed instead of separate equal-weight cards: today's interviews
 * first (most time-bound), then overdue follow-ups, then the rest of today's
 * calendar, then whatever's left of the highest-priority emails. Capped so
 * it stays scannable in a few seconds.
 */
function buildNeedsAttention(
  todaysEvents: (typeof calendarEvents.$inferSelect)[],
  needsFollowUp: (typeof jobs.$inferSelect)[],
  topEmails: (typeof emails.$inferSelect)[]
): AttentionItem[] {
  const interviews = todaysEvents.filter((e) => e.isInterview);
  const otherEvents = todaysEvents.filter((e) => !e.isInterview);

  const items: AttentionItem[] = [
    ...interviews.map((e): AttentionItem => ({
      id: `interview-${e.id}`,
      kind: "interview",
      title: e.title,
      meta: formatIST(e.start, "HH:mm"),
      href: e.linkedJobId ? `/jobs/${e.linkedJobId}` : "/calendar",
      badge: { label: "Interview", variant: "warning" },
    })),
    ...needsFollowUp.map((job): AttentionItem => ({
      id: `followup-${job.id}`,
      kind: "followup",
      title: `${job.title} · ${job.company}`,
      meta: `Applied ${relativeTime(job.statusUpdatedAt)} — due a follow-up`,
      href: `/jobs/${job.id}`,
      badge: { label: "Follow up", variant: "outline" },
    })),
    ...otherEvents.map((e): AttentionItem => ({
      id: `event-${e.id}`,
      kind: "event",
      title: e.title,
      meta: formatIST(e.start, "HH:mm"),
      href: e.linkedJobId ? `/jobs/${e.linkedJobId}` : "/calendar",
    })),
    ...topEmails
      .filter((e) => e.priorityScore >= 50)
      .slice(0, 3)
      .map((e): AttentionItem => ({
        id: `email-${e.id}`,
        kind: "email",
        title: e.subject,
        meta: e.priorityReason ?? "Priority email",
        href: e.linkedJobId ? `/jobs/${e.linkedJobId}` : "/email",
        badge: { label: String(e.priorityScore), variant: "success" },
      })),
  ];

  return items.slice(0, 6);
}

export async function getDashboardData() {
  const [allJobs, allEmails, allEvents, allProjects, allPosts] = await Promise.all([
    db.select().from(jobs),
    db.select().from(emails),
    db.select().from(calendarEvents),
    db.select().from(projects),
    db.select().from(posts),
  ]);

  const prefs = await getActiveFilters();
  const opts = preferencesToFilterOptions({ ...prefs, posted_within_hours: 24 });
  const topNewJobs = filterJobs(allJobs, opts)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 10);

  const needsFollowUp = allJobs.filter((job) => isFollowUpDue(job, allEmails));

  const topEmails = [...allEmails].sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 5);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysEvents = allEvents
    .filter((e) => e.start.slice(0, 10) === todayStr)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const activeProjects = allProjects
    .filter((p) => (p.manualStatus ?? p.activityStatus) === "Active")
    .sort((a, b) => (b.lastCommitAt ? new Date(b.lastCommitAt).getTime() : 0) - (a.lastCommitAt ? new Date(a.lastCommitAt).getTime() : 0));

  const draftPosts = [...allPosts]
    .filter((p) => p.status === "Draft")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const postIdeas = draftPosts.slice(0, 3);

  const needsAttention = buildNeedsAttention(todaysEvents, needsFollowUp, topEmails);

  const profile = await getProfile();
  const firstName = profile.name?.split(" ")[0] || null;
  const hourIST = Number(formatIST(new Date().toISOString(), "H"));
  const greeting = greetingFor(hourIST);
  const trends = computeWeeklyTrends(allJobs, allEmails);
  const daysSinceApplication = daysSinceLastApplication(allJobs);

  return {
    topNewJobs,
    needsFollowUp,
    topEmails,
    todaysEvents,
    activeProjects,
    postIdeas,
    draftPostsCount: draftPosts.length,
    needsAttention,
    greeting,
    firstName,
    trends,
    daysSinceApplication,
  };
}
