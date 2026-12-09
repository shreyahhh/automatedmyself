import { db } from "@/lib/db/client";
import { jobs, emails, calendarEvents, projects, posts } from "@/lib/db/schema";
import { getActiveFilters } from "@/lib/jobs/activeFilters";
import { filterJobs, preferencesToFilterOptions } from "@/lib/jobs/filters";
import { hoursSince } from "@/lib/time";

const FOLLOW_UP_DAYS = 7;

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

  const needsFollowUp = allJobs.filter((job) => {
    if (job.status !== "Applied") return false;
    if (!job.statusUpdatedAt || hoursSince(job.statusUpdatedAt) < FOLLOW_UP_DAYS * 24) return false;
    const repliedSince = allEmails.some(
      (e) => e.linkedJobId === job.id && new Date(e.receivedAt).getTime() > new Date(job.statusUpdatedAt!).getTime()
    );
    return !repliedSince;
  });

  const topEmails = [...allEmails].sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 5);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysEvents = allEvents
    .filter((e) => e.start.slice(0, 10) === todayStr)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const activeProjects = allProjects
    .filter((p) => (p.manualStatus ?? p.activityStatus) === "Active")
    .sort((a, b) => (b.lastCommitAt ? new Date(b.lastCommitAt).getTime() : 0) - (a.lastCommitAt ? new Date(a.lastCommitAt).getTime() : 0));

  const postIdeas = [...allPosts]
    .filter((p) => p.status === "Draft")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);

  return { topNewJobs, needsFollowUp, topEmails, todaysEvents, activeProjects, postIdeas };
}
