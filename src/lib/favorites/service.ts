import "server-only";

import { MAX_FAVORITES_LISTED } from "@/lib/config/library";
import { isMissingNamedColumnError, isMissingTableError } from "@/lib/supabase/missing-schema";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { CourseRow } from "@/lib/supabase/types";

import { canFavorite } from "./rules";

/** A favorite course, as the account page lists it. */
export interface FavoriteCourse {
  id: string;
  title: string;
  shareCode: string;
  subject: string | null;
  level: string | null;
  /** Cover image chosen by the owner, if any. */
  coverPath: string | null;
}

/**
 * Adds or removes a favorite, looked up by share code. Adding twice is a
 * no-op; removing is always allowed, even once the course is no longer
 * favorable (unpublished), so a stale favorite can be cleaned up.
 *
 * @returns `"not-found"` when the code matches no course, or the course cannot be favorited.
 * @throws If a query fails.
 */
export async function setFavorite(
  accountId: string,
  shareCode: string,
  favorite: boolean,
): Promise<"ok" | "not-found"> {
  const db = getSupabaseAdmin();
  const { data: course, error } = await db
    .from("courses")
    .select("id, status, owner_id")
    .eq("share_code", shareCode)
    .maybeSingle();
  if (error) throw new Error(`Course lookup failed: ${error.message}`);
  if (!course) return "not-found";

  if (!favorite) {
    const { error: deleteError } = await db
      .from("course_favorites")
      .delete()
      .eq("account_id", accountId)
      .eq("course_id", course.id);
    // Table not migrated yet: nothing can be favorited, so nothing to remove.
    if (isMissingTableError(deleteError)) return "ok";
    if (deleteError) throw new Error(`Favorite removal failed: ${deleteError.message}`);
    return "ok";
  }

  if (!canFavorite(course, accountId)) return "not-found";
  const { error: insertError } = await db
    .from("course_favorites")
    .upsert(
      { account_id: accountId, course_id: course.id },
      { onConflict: "account_id,course_id", ignoreDuplicates: true },
    );
  // No table yet: fail loudly so the action shows its generic message. Remove
  // these fallbacks once the favorites migration is applied everywhere.
  if (insertError) throw new Error(`Favorite insert failed: ${insertError.message}`);
  return "ok";
}

/**
 * Whether the account has the course in its favorites.
 *
 * @throws If the query fails.
 */
export async function isFavoriteCourse(accountId: string, courseId: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("course_favorites")
    .select("course_id")
    .eq("account_id", accountId)
    .eq("course_id", courseId)
    .maybeSingle();
  // Table not migrated yet: no favorites. Remove once the migration is everywhere.
  if (isMissingTableError(error)) return false;
  if (error) throw new Error(`Favorite lookup failed: ${error.message}`);
  return data !== null;
}

/**
 * Lists the favorites of an account that can still be opened (published, or
 * the account's own courses), newest favorite first, at most
 * `MAX_FAVORITES_LISTED`.
 *
 * @throws If the query fails.
 */
export async function listFavoriteCourses(accountId: string): Promise<FavoriteCourse[]> {
  const db = getSupabaseAdmin();
  // Two queries instead of an embedded select: the generated types declare
  // no relationships, so an embed would not be type-checked.
  const { data: rows, error } = await db
    .from("course_favorites")
    .select("course_id")
    .eq("account_id", accountId)
    .order("created_at", { ascending: false });
  // Table not migrated yet: no favorites. Remove once the migration is everywhere.
  if (isMissingTableError(error)) return [];
  if (error) throw new Error(`Favorites listing failed: ${error.message}`);
  if (rows.length === 0) return [];

  const columns = "id, title, share_code, subject, level, status, owner_id";
  const ids = rows.map((row) => row.course_id);
  type Row = Pick<
    CourseRow,
    "id" | "title" | "share_code" | "subject" | "level" | "status" | "owner_id" | "cover_path"
  >;
  const query = (select: string) =>
    db.from("courses").select(select).in("id", ids).returns<Row[]>();
  let { data: courses, error: coursesError } = await query(`${columns}, cover_path`);
  // The database predates the covers migration. Remove once 20261208110000 is applied everywhere.
  if (isMissingNamedColumnError(coursesError, "cover_path")) {
    ({ data: courses, error: coursesError } = await query(columns));
    courses = courses?.map((course) => ({ ...course, cover_path: null })) ?? null;
  }
  if (coursesError || !courses)
    throw new Error(`Favorites listing failed: ${coursesError?.message ?? "no data"}`);

  const byId = new Map(courses.map((course) => [course.id, course]));
  const favorites: FavoriteCourse[] = [];
  for (const row of rows) {
    const course = byId.get(row.course_id);
    if (!course || !canFavorite(course, accountId)) continue;
    favorites.push({
      id: course.id,
      title: course.title,
      shareCode: course.share_code,
      subject: course.subject,
      level: course.level,
      coverPath: course.cover_path,
    });
    if (favorites.length >= MAX_FAVORITES_LISTED) break;
  }
  return favorites;
}
