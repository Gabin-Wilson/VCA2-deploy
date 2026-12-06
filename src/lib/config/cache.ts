/**
 * Server cache of the public course data (ADR 0021): lifetimes and tags of the
 * `"use cache"` readers in `src/lib/courses/public.ts` and
 * `src/lib/library/service.ts`. Every write to a course invalidates its tag
 * (`src/lib/cache/invalidate.ts`), so the lifetimes only bound how stale data
 * edited outside the app (Supabase dashboard, SQL) can get.
 */

/** A `cacheLife` profile, in seconds (see `next.config.ts`). */
interface CacheProfile {
  /** How long a browser reuses the data without asking the server. */
  stale: number;
  /** After this, the next request refreshes the entry in the background. */
  revalidate: number;
  /** After this without requests, the next one waits for fresh data. */
  expire: number;
}

/**
 * Profiles registered in `next.config.ts` under `cacheLife`.
 *
 * - `course`: a published course, its questions, lessons and overview. A
 *   `stale` of 5 minutes or more lets a `<Link prefetch>` carry the page.
 * - `library`: the public library listing, whose counters (players,
 *   duplications) move without any write to the course itself.
 */
export const CACHE_PROFILES = {
  course: { stale: 300, revalidate: 600, expire: 86_400 },
  library: { stale: 60, revalidate: 60, expire: 3_600 },
} as const satisfies Record<string, CacheProfile>;

/** Tag of every cached read about one course (row, questions, lessons, overview). */
export function courseCacheTag(courseId: string): string {
  return `course:${courseId}`;
}

/**
 * Tag of a share code lookup. A code matching no course is cached too, so the
 * course created or duplicated with that code must invalidate it.
 */
export function shareCodeCacheTag(shareCode: string): string {
  return `share-code:${shareCode}`;
}

/** Tag of the public library listings. */
export const LIBRARY_CACHE_TAG = "library";
