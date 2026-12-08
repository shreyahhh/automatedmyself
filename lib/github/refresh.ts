import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { projects } from "@/lib/db/schema";
import { getSettings } from "@/lib/settings";
import { config } from "@/lib/config";
import { nowIso } from "@/lib/time";
import { computeActivityStatus } from "./activity";
import { computeCompletionEstimate, suggestNextStep } from "./completion";
import { fetchRepos, fetchCommits, fetchIssuesSummary, fetchLanguages, fetchReadmeText, fetchRootContents } from "./client";
import { MOCK_REPOS } from "./mock";

export interface ProjectRefreshResult {
  processed: number;
  sourceErrors: string[];
}

interface RepoData {
  fullName: string;
  name: string;
  description: string | null;
  archived: boolean;
  homepage: string | null;
  lastCommitAt: string | null;
  languages: string[];
  openIssues: number;
  closedIssues: number;
  openPRs: number;
  hasTests: boolean;
  hasCI: boolean;
  readmeText: string;
  commitHeatmap: { date: string; count: number }[];
}

function dayKey(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function mockRepoData(): RepoData[] {
  return MOCK_REPOS.map((r) => {
    const counts = new Map<string, number>();
    for (const d of r.commitDays) counts.set(dayKey(d), (counts.get(dayKey(d)) ?? 0) + 1);
    return {
      fullName: r.fullName,
      name: r.name,
      description: r.description,
      archived: r.archived,
      homepage: r.homepage,
      lastCommitAt: r.daysSinceLastCommit != null ? new Date(Date.now() - r.daysSinceLastCommit * 86_400_000).toISOString() : null,
      languages: r.languages,
      openIssues: r.openIssues,
      closedIssues: r.closedIssues,
      openPRs: r.openPRs,
      hasTests: r.hasTests,
      hasCI: r.hasCI,
      readmeText: r.readmeText,
      commitHeatmap: Array.from(counts.entries()).map(([date, count]) => ({ date, count })),
    };
  });
}

async function liveRepoData(sourceErrors: string[]): Promise<RepoData[]> {
  if (!config.githubUsername) {
    sourceErrors.push("GITHUB_USERNAME is not set — see MORNING_TODO.md.");
    return [];
  }

  const repos = await fetchRepos(config.githubUsername);
  const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const results: RepoData[] = [];

  for (const repo of repos) {
    if (repo.fork) continue;
    try {
      const [commits, issuesSummary, languages, readmeText, rootContents] = await Promise.all([
        fetchCommits(repo.full_name, since),
        fetchIssuesSummary(repo.full_name),
        fetchLanguages(repo.full_name),
        fetchReadmeText(repo.full_name),
        fetchRootContents(repo.full_name),
      ]);

      const counts = new Map<string, number>();
      let lastCommitAt: string | null = null;
      for (const c of commits) {
        const date = c.commit.author?.date;
        if (!date) continue;
        const key = date.slice(0, 10);
        counts.set(key, (counts.get(key) ?? 0) + 1);
        if (!lastCommitAt || date > lastCommitAt) lastCommitAt = date;
      }
      if (!lastCommitAt) lastCommitAt = repo.pushed_at;

      const hasTests = rootContents.some((e) => e.type === "dir" && /^(test|tests|__tests__|spec)$/i.test(e.name));
      const hasCI = rootContents.some((e) => e.type === "dir" && e.name === ".github");

      results.push({
        fullName: repo.full_name,
        name: repo.name,
        description: repo.description,
        archived: repo.archived,
        homepage: repo.homepage,
        lastCommitAt,
        languages,
        openIssues: issuesSummary.openIssues,
        closedIssues: issuesSummary.closedIssues,
        openPRs: issuesSummary.openPRs,
        hasTests,
        hasCI,
        readmeText,
        commitHeatmap: Array.from(counts.entries()).map(([date, count]) => ({ date, count })),
      });
    } catch (err) {
      sourceErrors.push(`${repo.full_name}: ${(err as Error).message}`);
    }
  }
  return results;
}

export async function refreshProjects(): Promise<ProjectRefreshResult> {
  const settings = await getSettings();
  const sourceErrors: string[] = [];
  const repoData = settings.mockMode ? mockRepoData() : await liveRepoData(sourceErrors);

  let processed = 0;
  for (const repo of repoData) {
    const completion = computeCompletionEstimate({
      readmeText: repo.readmeText,
      hasTests: repo.hasTests,
      hasCI: repo.hasCI,
      hasDeployUrl: Boolean(repo.homepage),
      openIssues: repo.openIssues,
      closedIssues: repo.closedIssues,
    });
    const activityStatus = computeActivityStatus(repo.lastCommitAt, repo.archived);
    const nextSuggestion = suggestNextStep(
      { readmeText: repo.readmeText, hasTests: repo.hasTests, hasCI: repo.hasCI, hasDeployUrl: Boolean(repo.homepage), openIssues: repo.openIssues, closedIssues: repo.closedIssues },
      completion.pct
    );

    const [existing] = await db.select().from(projects).where(eq(projects.repoFullName, repo.fullName)).limit(1);
    const now = nowIso();
    const row = {
      repoFullName: repo.fullName,
      name: repo.name,
      description: repo.description,
      activityStatus,
      completionPct: completion.pct,
      completionReasoning: completion.reasoning,
      lastCommitAt: repo.lastCommitAt,
      languages: repo.languages,
      openIssues: repo.openIssues,
      openPRs: repo.openPRs,
      hasTests: repo.hasTests,
      hasCI: repo.hasCI,
      deployUrl: repo.homepage,
      commitHeatmap: repo.commitHeatmap,
      nextSuggestion,
      updatedAt: now,
    };

    if (existing) {
      await db.update(projects).set(row).where(eq(projects.id, existing.id)); // manualStatus untouched — it always wins
    } else {
      await db.insert(projects).values({ id: randomUUID(), ...row, manualStatus: null });
    }
    processed += 1;
  }

  return { processed, sourceErrors };
}
