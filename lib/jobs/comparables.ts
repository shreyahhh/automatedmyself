import { isNotNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { jobs } from "@/lib/db/schema";
import { cityTierFor, loadFxRates, toInrLpa } from "@/lib/jobs/salary";

export type ComparablesByGroup = Map<string, { minLpa: number; maxLpa: number }[]>;

/** Existing listed-salary jobs, grouped by `${roleCategory}|${cityTier}`, used by the salary estimator. */
export async function buildComparablesByGroup(): Promise<ComparablesByGroup> {
  const existingWithSalary = await db.select().from(jobs).where(isNotNull(jobs.salaryMin));
  const rates = loadFxRates();
  const map: ComparablesByGroup = new Map();

  for (const row of existingWithSalary) {
    if (row.salaryMin == null) continue;
    const tier = cityTierFor(row.location, row.workMode);
    const key = `${row.roleCategory ?? "Other"}|${tier}`;
    const period = (row.salaryPeriod as "year" | "month") ?? "year";
    const minLpa = toInrLpa(row.salaryMin, row.salaryCurrency ?? "INR", rates, period);
    const maxLpa = row.salaryMax != null ? toInrLpa(row.salaryMax, row.salaryCurrency ?? "INR", rates, period) : minLpa;
    const arr = map.get(key) ?? [];
    arr.push({ minLpa, maxLpa });
    map.set(key, arr);
  }
  return map;
}
