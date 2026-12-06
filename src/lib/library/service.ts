import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { invalidateCourse, invalidateShareCode } from "@/lib/cache/invalidate";
import { LIBRARY_CACHE_TAG } from "@/lib/config/cache";
import { LIBRARY_PAGE_SIZE } from "@/lib/config/library";
import { SHARE_CODE_MAX_ATTEMPTS } from "@/lib/config/courses";
import { generateSecretToken, generateShareCode, hashToken } from "@/lib/security/tokens";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { isMissingFunctionError } from "@/lib/supabase/missing-schema";
import type { PublicCourseRow } from "@/lib/supabase/types";

import { escapeLikePattern, type LibraryFilters, type ListingSettings } from "./schemas";

/** Postgres error code for a unique constraint violation. */
const UNIQUE_VIOLATION = "23505";
/** Message raised by `fork_course` when the source cannot be duplicated. */
const DB_NOT_REMIXABLE = "not_remixable";

const uuidSchema = z.uuid();

/** One page of the library. */
export interface LibraryPage {
  courses: PublicCourseRow[];
  /** Whether a next page exists. */
  hasMore: boolean;
}

/**
 * Lists the published public courses matching the filters, one page at a
 * time. Asks for one extra row to know whether a next page exists.
 *
 * A visitor's page is the same for everyone with the same filters: it comes
 * from the server cache (ADR 0021). A signed-in account's page marks its
 * favorites, so it is read fresh.
 *
 * @param accountId - Signed-in account, to mark its favorites and apply the
 *   favorites filter; `null` or absent for a visitor, who gets no favorites.
 * @throws If the query fails.
 */
export async function listPublicCourses(
  filters: LibraryFilters,
  accountId?: string | null,
): Promise<LibraryPage> {
  if (!accountId) return listPublicCoursesForVisitors(filters);
  return queryPublicCourses(filters, accountId);
}

/** Cached library page of a visitor, keyed by the filters. */
async function listPublicCoursesForVisitors(filters: LibraryFilters): Promise<LibraryPage> {
  "use cache";
  cacheLife("library");
  cacheTag(LIBRARY_CACHE_TAG);
  return queryPublicCourses(filters, null);
}

async function queryPublicCourses(
  filters: LibraryFilters,
  accountId: string | null,
): Promise<LibraryPage> {
  const db = getSupabaseAdmin();
  const legacyArgs = {
    p_search: filters.q ? escapeLikePattern(filters.q) : null,
    p_subject: filters.matiere ?? null,
    p_level: filters.niveau ?? null,
    p_sort: filters.tri,
    p_limit: LIBRARY_PAGE_SIZE + 1,
    p_offset: (filters.page - 1) * LIBRARY_PAGE_SIZE,
  };
  const favoritesOnly = Boolean(accountId) && filters.favoris;
  let { data, error } = await db.rpc("list_public_courses", {
    ...legacyArgs,
    p_account_id: accountId ?? null,
    p_favorites_only: favoritesOnly,
  });
  if (isMissingFunctionError(error)) {
    // The database predates the favorites migration: its function takes the six
    // legacy arguments only. Retry without favorites; remove once the migration
    // is applied everywhere.
    if (favoritesOnly) return { courses: [], hasMore: false };
    ({ data, error } = await db.rpc("list_public_courses", legacyArgs));
    if (data) data = data.map((course) => ({ ...course, is_favorite: false }));
  }
  if (error) throw new Error(`Library listing failed: ${error.message}`);
  if (!data) throw new Error("Library listing failed: no data returned");
  return {
    // Before the covers migration the function returns no `cover_path`.
    courses: data
      .slice(0, LIBRARY_PAGE_SIZE)
      .map((course) => ({ ...course, cover_path: course.cover_path ?? null })),
    hasMore: data.length > LIBRARY_PAGE_SIZE,
  };
}

/**
 * Duplicates a public course into a new private draft owned by `ownerId`
 * (`fork_course`). The copy gets its own share code and an admin token
 * nobody knows: it is managed through the account only.
 *
 * @returns The new course id, or `"not-remixable"` when the source cannot be duplicated.
 * @throws If the copy fails, or no free share code is found after the configured attempts.
 */
export async function forkCourse(
  sourceId: string,
  ownerId: string,
): Promise<string | "not-remixable"> {
  if (!uuidSchema.safeParse(sourceId).success) return "not-remixable";
  for (let attempt = 0; attempt < SHARE_CODE_MAX_ATTEMPTS; attempt += 1) {
    const shareCode = generateShareCode();
    const { data, error } = await getSupabaseAdmin().rpc("fork_course", {
      p_source_id: sourceId,
      p_owner_id: ownerId,
      p_share_code: shareCode,
      p_admin_token_hash: hashToken(generateSecretToken()),
    });
    if (!error) {
      invalidateShareCode(shareCode);
      return data;
    }
    if (error.message === DB_NOT_REMIXABLE) return "not-remixable";
    // A taken share code is the only collision worth retrying with a new one.
    if (error.code !== UNIQUE_VIOLATION) throw new Error(`Course fork failed: ${error.message}`);
  }
  throw new Error("Course fork failed: no free share code found");
}

/**
 * Shows the course in the public library, or hides it. The caller has checked
 * the rights and, for "public", that the course has an owner, a subject and a
 * level (the database refuses a public course without them).
 *
 * @throws If the update fails.
 */
export async function setCourseVisibility(
  courseId: string,
  visibility: ListingSettings["visibility"],
): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("courses")
    .update({ visibility })
    .eq("id", courseId);
  if (error) throw new Error(`Course visibility update failed: ${error.message}`);
  invalidateCourse(courseId);
}

/**
 * Saves the library settings of a course. The caller has checked that the
 * signed-in account owns it.
 *
 * @throws If the update fails.
 */
export async function updateCourseListing(
  courseId: string,
  settings: ListingSettings,
): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("courses")
    .update({
      visibility: settings.visibility,
      subject: settings.subject ?? null,
      level: settings.level ?? null,
      description: settings.description,
      allow_remix: settings.allowRemix,
    })
    .eq("id", courseId);
  if (error) throw new Error(`Course listing update failed: ${error.message}`);
  invalidateCourse(courseId);
}
