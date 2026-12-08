import type { NormalizedJob } from "./sources/types";

export interface DedupedJob extends NormalizedJob {
  sources: { name: string; url: string }[];
}

/** Same dedupeKey (company + title + location, normalized) -> one row listing every source link. */
export function dedupeJobs(jobs: NormalizedJob[]): DedupedJob[] {
  const byKey = new Map<string, DedupedJob>();

  for (const job of jobs) {
    const existing = byKey.get(job.dedupeKey);
    if (!existing) {
      byKey.set(job.dedupeKey, { ...job, sources: [{ name: job.source, url: job.sourceUrl }] });
      continue;
    }

    existing.sources.push({ name: job.source, url: job.sourceUrl });

    // Prefer the version with a known posting date and a longer description.
    const existingBetter =
      (!existing.dateUnknown && job.dateUnknown) ||
      (existing.dateUnknown === job.dateUnknown && existing.description.length >= job.description.length);
    if (!existingBetter) {
      byKey.set(job.dedupeKey, { ...job, sources: existing.sources });
    }

    // Merge salary info if the kept version is missing it but this one has it.
    const kept = byKey.get(job.dedupeKey)!;
    if (kept.salaryMin === undefined && job.salaryMin !== undefined) {
      kept.salaryMin = job.salaryMin;
      kept.salaryMax = job.salaryMax;
      kept.salaryCurrency = job.salaryCurrency;
      kept.salaryPeriod = job.salaryPeriod;
    }
  }

  return Array.from(byKey.values());
}
