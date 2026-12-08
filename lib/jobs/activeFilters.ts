import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";
import { getJobPreferences, type JobPreferences } from "@/lib/profile";

const KEY = "jobFilters";

/** Sticky, DB-backed active filters — seeded from job_preferences.yaml, then editable from the UI without touching the file. */
export async function getActiveFilters(): Promise<JobPreferences> {
  const [row] = await db.select().from(settings).where(eq(settings.key, KEY)).limit(1);
  if (row) return JSON.parse(row.value) as JobPreferences;
  return getJobPreferences();
}

export async function updateActiveFilters(partial: Partial<JobPreferences>): Promise<JobPreferences> {
  const current = await getActiveFilters();
  const next = { ...current, ...partial };
  await db
    .insert(settings)
    .values({ key: KEY, value: JSON.stringify(next) })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(next) } });
  return next;
}

export async function resetActiveFiltersToDefaults(): Promise<JobPreferences> {
  const defaults = getJobPreferences();
  await db
    .insert(settings)
    .values({ key: KEY, value: JSON.stringify(defaults) })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(defaults) } });
  return defaults;
}
