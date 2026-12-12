"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonTable } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { useHotkeys } from "@/lib/hooks/use-hotkeys";
import { FiltersBar } from "@/components/jobs/filters-bar";
import { SearchX } from "lucide-react";
import type { jobs as jobsTable } from "@/lib/db/schema";
import type { JobPreferences } from "@/lib/profile";

type JobRow = typeof jobsTable.$inferSelect & { needsFollowUp?: boolean };

const STATUSES = ["New", "Interested", "Applied", "Interviewing", "Offer", "Rejected", "Skipped"];

function relativeTimeClient(iso: string | null): string {
  if (!iso) return "date unknown";
  const diffMs = Date.now() - new Date(iso).getTime();
  const hours = Math.round(diffMs / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function salaryLabel(job: JobRow): string {
  if (job.salaryMin != null) {
    const unit = job.salaryCurrency === "INR" ? "" : ` ${job.salaryCurrency}`;
    const fmt = (n: number) => (job.salaryCurrency === "INR" ? `₹${(n / 100000).toFixed(1)}L` : n.toLocaleString());
    return job.salaryMax ? `${fmt(job.salaryMin)}–${fmt(job.salaryMax)}${unit}` : `${fmt(job.salaryMin)}${unit}`;
  }
  if (job.salaryEstimatedMinLpa != null) {
    return `~₹${job.salaryEstimatedMinLpa}–${job.salaryEstimatedMaxLpa}L (est.)`;
  }
  return "—";
}

export function JobsTable() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [filters, setFilters] = useState<JobPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState("");

  // View-only filters: narrow what's already loaded, don't persist to job_preferences.yaml.
  const [sourceFilter, setSourceFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [minScore, setMinScore] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/jobs");
    const data = await res.json();
    setJobs(data.jobs);
    setFilters(data.filters);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    setRefreshMsg("");
    const res = await fetch("/api/jobs/refresh", { method: "POST" });
    const result = await res.json();
    setRefreshMsg(
      `Fetched ${result.fetched}, ${result.deduped} unique, ${result.upserted} saved.` +
        (result.sourceErrors?.length ? ` ${result.sourceErrors.length} source(s) failed.` : "")
    );
    setRefreshing(false);
    await load();
  }

  useHotkeys({ r: refresh }, !refreshing);

  async function updateStatus(id: string, status: string) {
    const previous = jobs.find((j) => j.id === id)?.status;
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status } : j)));
    const res = await fetch(`/api/jobs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status: previous ?? j.status } : j)));
      toast("Couldn't save that status change — try again.", "error");
    }
  }

  const sources = Array.from(
    new Set(jobs.flatMap((j) => (j.sources as { name: string }[]).map((s) => s.name)))
  ).sort();

  const visibleJobs = jobs.filter((job) => {
    const jobSources = (job.sources as { name: string }[]).map((s) => s.name);
    if (sourceFilter && !jobSources.includes(sourceFilter)) return false;
    if (statusFilter && job.status !== statusFilter) return false;
    if (job.matchScore < minScore) return false;
    return true;
  });

  const hasViewFilters = Boolean(sourceFilter || statusFilter || minScore > 0);

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Saved filters</p>
          {filters ? <FiltersBar initial={filters} onChange={load} /> : <Skeleton className="h-9 w-full max-w-md" />}
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">This view only</p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="vf-source" className="text-xs text-muted-foreground">
                Source
              </Label>
              <Select id="vf-source" className="h-8 w-36 text-xs" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
                <option value="">All sources</option>
                {sources.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="vf-status" className="text-xs text-muted-foreground">
                Status
              </Label>
              <Select id="vf-status" className="h-8 w-36 text-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="vf-score" className="text-xs text-muted-foreground">
                Min match score: {minScore}
              </Label>
              <input
                id="vf-score"
                type="range"
                min={0}
                max={100}
                step={5}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="h-8 w-36 accent-primary"
              />
            </div>
            {hasViewFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSourceFilter("");
                  setStatusFilter("");
                  setMinScore(0);
                }}
              >
                Clear view filters
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button onClick={refresh} disabled={refreshing}>
            {refreshing ? "Refreshing…" : "Refresh jobs"}
          </Button>
          <kbd className="hidden rounded border border-border px-1 py-0.5 text-[10px] text-muted-foreground sm:inline">r</kbd>
          <span className="text-xs text-muted-foreground">{refreshMsg || (!loading && `Showing ${visibleJobs.length} of ${jobs.length} jobs`)}</span>
        </div>
        <a href="/api/jobs?format=csv" download="jobs.csv">
          <Button variant="outline" size="sm">
            Export CSV
          </Button>
        </a>
      </div>

      {loading ? (
        <SkeletonTable rows={6} columns={6} />
      ) : visibleJobs.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No jobs match"
          description={hasViewFilters ? "Try clearing the view-only filters above, or widen your saved filters." : "Try widening your saved filters, or hit Refresh jobs."}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job</TableHead>
              <TableHead>Salary</TableHead>
              <TableHead>Match</TableHead>
              <TableHead>Posted</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Source(s)</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleJobs.map((job) => (
              <TableRow key={job.id}>
                <TableCell className="max-w-xs">
                  <Link href={`/jobs/${job.id}`} className="font-medium hover:underline">
                    {job.title}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {job.company}
                    {job.location && ` · ${job.location}`}
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-sm font-medium">{salaryLabel(job)}</TableCell>
                <TableCell>
                  <Badge variant={job.matchScore >= 70 ? "success" : job.matchScore >= 40 ? "warning" : "outline"}>
                    {job.matchScore}
                  </Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{relativeTimeClient(job.postedAt)}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{job.workMode}</TableCell>
                <TableCell className="text-xs">
                  {(job.sources as { name: string; url: string }[]).map((s, i) => (
                    <a key={i} href={s.url} target="_blank" rel="noreferrer" className="mr-1 text-primary hover:underline">
                      {s.name}
                    </a>
                  ))}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Select
                      aria-label={`Status for ${job.title}`}
                      className="h-8 w-32 text-xs"
                      value={job.status}
                      onChange={(e) => updateStatus(job.id, e.target.value)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                    {job.needsFollowUp && (
                      <Badge variant="warning" title="Applied 7+ days ago with no reply">
                        Follow up
                      </Badge>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
