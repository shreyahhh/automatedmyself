import { db } from "@/lib/db/client";
import { projects } from "@/lib/db/schema";

export interface BuildActivity {
  name: string;
  commitsToday: number;
  commitsThisWeek: number;
  activityStatus: string;
}

/** Deterministic, real data only — never invented — for "building in public" / build-update posts. */
export async function getRecentBuildActivity(): Promise<BuildActivity[]> {
  const rows = await db.select().from(projects);
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  return rows
    .map((p) => {
      const heatmap = p.commitHeatmap as { date: string; count: number }[];
      const commitsToday = heatmap.find((h) => h.date === today)?.count ?? 0;
      const commitsThisWeek = heatmap.filter((h) => new Date(h.date).getTime() >= weekAgo).reduce((sum, h) => sum + h.count, 0);
      return { name: p.name, commitsToday, commitsThisWeek, activityStatus: p.activityStatus };
    })
    .filter((a) => a.commitsThisWeek > 0)
    .sort((a, b) => b.commitsThisWeek - a.commitsThisWeek);
}

export function formatBuildActivity(activity: BuildActivity[]): string {
  if (activity.length === 0) return "No commit activity in the last 7 days.";
  return activity.map((a) => `${a.name}: ${a.commitsThisWeek} commit(s) this week${a.commitsToday > 0 ? " (active today)" : ""}`).join("\n");
}
