import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { httpCache } from "@/lib/db/schema";
import { config } from "@/lib/config";
import { nowIso } from "@/lib/time";

const USER_AGENT = "command-center/0.1 (+personal job search dashboard; contact via GitHub profile)";

export interface CachedCallOptions {
  /** Unique per logical request, e.g. `greenhouse:razorpay` or `gmail:recent-messages`. */
  cacheKey: string;
  source: string;
  ttlMs?: number;
}

export interface CachedFetchOptions extends CachedCallOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  /** Defaults to GET. POST sends `body` as JSON with a `Content-Type: application/json` header. */
  method?: "GET" | "POST";
  body?: unknown;
}

/**
 * Runs `fn` with a shared, DB-backed cache (don't re-run the same key within ttlMs).
 * Never throws on failure — returns the stale cached value if one exists, otherwise null,
 * so one broken source never breaks a whole refresh.
 */
export async function cachedCall<T>(opts: CachedCallOptions, fn: () => Promise<T>): Promise<T | null> {
  const ttlMs = opts.ttlMs ?? config.cacheTtlMs;
  const [cached] = await db.select().from(httpCache).where(eq(httpCache.cacheKey, opts.cacheKey)).limit(1);

  if (cached) {
    const age = Date.now() - new Date(cached.fetchedAt).getTime();
    if (age < ttlMs) {
      return cached.responseJson as T;
    }
  }

  try {
    const result = await fn();

    await db
      .insert(httpCache)
      .values({ id: opts.cacheKey, cacheKey: opts.cacheKey, source: opts.source, fetchedAt: nowIso(), responseJson: result })
      .onConflictDoUpdate({
        target: httpCache.cacheKey,
        set: { fetchedAt: nowIso(), responseJson: result, source: opts.source },
      });

    return result;
  } catch (err) {
    console.warn(`[httpCache] ${opts.source} call failed:`, (err as Error).message);
    return cached ? (cached.responseJson as T) : null;
  }
}

/**
 * Fetches JSON with the same shared cache, plus a descriptive User-Agent.
 */
export async function cachedFetchJson<T>(url: string, opts: CachedFetchOptions): Promise<T | null> {
  return cachedCall<T>(opts, async () => {
    const res = await fetch(url, {
      method: opts.method ?? "GET",
      headers: {
        "User-Agent": USER_AGENT,
        ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...opts.headers,
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
    });
    if (!res.ok) throw new Error(`${opts.source} responded ${res.status} for ${url}`);
    return (await res.json()) as T;
  });
}
