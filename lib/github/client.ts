import { cachedFetchJson } from "@/lib/cache/httpCache";
import { config } from "@/lib/config";

const API = "https://api.github.com";

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
  if (config.githubToken) headers.Authorization = `Bearer ${config.githubToken}`;
  return headers;
}

export interface GhRepo {
  name: string;
  full_name: string;
  description: string | null;
  homepage: string | null;
  archived: boolean;
  fork: boolean;
  pushed_at: string;
  html_url: string;
}

export interface GhCommit {
  commit: { author: { date: string } | null };
}

export interface GhIssue {
  pull_request?: unknown;
  state: string;
}

export interface GhReadme {
  content: string;
  encoding: string;
}

export interface GhContentEntry {
  name: string;
  type: "file" | "dir";
}

export async function fetchRepos(username: string): Promise<GhRepo[]> {
  const data = await cachedFetchJson<GhRepo[]>(`${API}/users/${username}/repos?per_page=100&sort=pushed`, {
    cacheKey: `github:repos:${username}`,
    source: "github",
    headers: authHeaders(),
  });
  return data ?? [];
}

export async function fetchCommits(fullName: string, sinceIso: string): Promise<GhCommit[]> {
  const data = await cachedFetchJson<GhCommit[]>(
    `${API}/repos/${fullName}/commits?since=${encodeURIComponent(sinceIso)}&per_page=100`,
    { cacheKey: `github:commits:${fullName}`, source: "github", headers: authHeaders() }
  );
  return data ?? [];
}

/** Open issues (excluding PRs), open PRs, and a recent closed-issues count (capped at 100) for the completion ratio. */
export async function fetchIssuesSummary(fullName: string): Promise<{ openIssues: number; openPRs: number; closedIssues: number }> {
  const [openAll, closedAll] = await Promise.all([
    cachedFetchJson<GhIssue[]>(`${API}/repos/${fullName}/issues?state=open&per_page=100`, {
      cacheKey: `github:issues-open:${fullName}`,
      source: "github",
      headers: authHeaders(),
    }),
    cachedFetchJson<GhIssue[]>(`${API}/repos/${fullName}/issues?state=closed&per_page=100`, {
      cacheKey: `github:issues-closed:${fullName}`,
      source: "github",
      headers: authHeaders(),
    }),
  ]);
  const open = openAll ?? [];
  const closed = closedAll ?? [];
  return {
    openIssues: open.filter((i) => !i.pull_request).length,
    openPRs: open.filter((i) => Boolean(i.pull_request)).length,
    closedIssues: closed.filter((i) => !i.pull_request).length,
  };
}

export async function fetchLanguages(fullName: string): Promise<string[]> {
  const data = await cachedFetchJson<Record<string, number>>(`${API}/repos/${fullName}/languages`, {
    cacheKey: `github:languages:${fullName}`,
    source: "github",
    headers: authHeaders(),
  });
  return data ? Object.keys(data) : [];
}

export async function fetchReadmeText(fullName: string): Promise<string> {
  const data = await cachedFetchJson<GhReadme>(`${API}/repos/${fullName}/readme`, {
    cacheKey: `github:readme:${fullName}`,
    source: "github",
    headers: authHeaders(),
  });
  if (!data?.content) return "";
  try {
    return Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf-8").toString("utf-8");
  } catch {
    return "";
  }
}

export async function fetchRootContents(fullName: string): Promise<GhContentEntry[]> {
  const data = await cachedFetchJson<GhContentEntry[]>(`${API}/repos/${fullName}/contents`, {
    cacheKey: `github:contents:${fullName}`,
    source: "github",
  });
  return Array.isArray(data) ? data : [];
}
