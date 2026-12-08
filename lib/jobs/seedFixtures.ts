import { refreshJobs } from "@/lib/jobs/refresh";

/** Reuses the normal refresh pipeline (dedupe, salary estimation, match scoring) against the mock source. */
export async function seedJobs(): Promise<void> {
  const result = await refreshJobs();
  console.log(`  jobs: fetched ${result.fetched}, upserted ${result.upserted}`);
}
