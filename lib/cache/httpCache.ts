import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { httpCache } from "@/lib/db/schema";
import { config } from "@/lib/config";
import { nowIso } from "@/lib/time";

const USER_AGENT = "command-center/0.1 (+personal job search dashboard; contact via GitHub profile)";

export interface CachedFetchOptions {
  /** Unique per logical request, e.g. `greenhouse:razorpay` or `remotive:all`. */
  cacheKey: string;
  source: string;
  ttlMs?: number;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

/**
 * Fetches JSON with a shared, DB-backed cache (don't re-fetch the same key within ttlMs)
 * and a descriptive User-Agent. Never throws on fetch failure — returns the stale cached
 * value if one exists, otherwise null, so one broken source never breaks a whole refresh.
 */
export async function cachedFetchJson<T>(url: string, opts: CachedFetchOptions): Promise<T | null> {
  const ttlMs = opts.ttlMs ?? config.cacheTtlMs;
  const [cached] = await db.select().from(httpCache).where(eq(httpCache.cacheKey, opts.cacheKey)).limit(1);

  if (cached) {
    const age = Date.now() - new Date(cached.fetchedAt).getTime();
    if (age < ttlMs) {
      return cached.responseJson as T;
    }
  }

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, ...opts.headers },
      signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
    });
    if (!res.ok) throw new Error(`${opts.source} responded ${res.status} for ${url}`);
    const json = (await res.json()) as T;

    await db
      .insert(httpCache)
      .values({ id: opts.cacheKey, cacheKey: opts.cacheKey, source: opts.source, fetchedAt: nowIso(), responseJson: json })
      .onConflictDoUpdate({
        target: httpCache.cacheKey,
        set: { fetchedAt: nowIso(), responseJson: json, source: opts.source },
      });

    return json;
  } catch (err) {
    console.warn(`[httpCache] ${opts.source} fetch failed:`, (err as Error).message);
    return cached ? (cached.responseJson as T) : null;
  }
}
