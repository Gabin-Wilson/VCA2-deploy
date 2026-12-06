import "server-only";

import { revalidateTag } from "next/cache";

import { courseCacheTag, LIBRARY_CACHE_TAG, shareCodeCacheTag } from "@/lib/config/cache";

/**
 * Invalidation of the server cache of public course data (ADR 0021). The
 * services that write a course call these right after the write, so no caller
 * can forget it. Only callable where `revalidateTag` is: Server Functions and
 * Route Handlers, which are the only places that write.
 *
 * `expire: 0` drops the entries at once: the next read waits for fresh data
 * instead of getting the old one while it refreshes, so the teacher sees the
 * change on the next page and a student's next run uses the new questions.
 */
const NOW = { expire: 0 };

/**
 * Invalidates everything cached about a course (row, questions, lessons,
 * overview) and the library listings, which show its title, cover and counts.
 */
export function invalidateCourse(courseId: string): void {
  revalidateTag(courseCacheTag(courseId), NOW);
  revalidateTag(LIBRARY_CACHE_TAG, NOW);
}

/**
 * Invalidates a share code lookup, after a course is created or duplicated
 * with that code: a lookup made before may have cached "no such course".
 */
export function invalidateShareCode(shareCode: string): void {
  revalidateTag(shareCodeCacheTag(shareCode), NOW);
  revalidateTag(LIBRARY_CACHE_TAG, NOW);
}
