import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { courseCacheTag, shareCodeCacheTag } from "@/lib/config/cache";
import type { GameId } from "@/lib/config/game";
import { availableGameIds, countByFormat } from "@/lib/game/availability";
import { rowToLesson } from "@/lib/lessons/mappers";
import type { Lesson } from "@/lib/lessons/types";
import { normalizeShareCode } from "@/lib/security/tokens";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { CourseRow, QuestionRow } from "@/lib/supabase/types";

/**
 * Cached reads of the public data of a course (ADR 0021): the course row,
 * its questions, its lessons. They live in the server cache (`"use cache"`)
 * under the tag of the course, which every write invalidates
 * (`src/lib/cache/invalidate.ts`).
 *
 * Nothing here depends on the player, and the cached values stay on the
 * server: questions keep their answers, so they leave only through
 * `toPublicQuestion` or after the student has answered, as before.
 *
 * Cached functions return plain values and throw plain errors: an error
 * crossing the cache boundary loses its class, so callers decide on `null`.
 */

/** The public part of a published course: never the admin token hash. */
export type PublishedCourse = Pick<CourseRow, "id" | "title" | "share_code" | "disabled_games"> & {
  /** Course summary shown above the lessons; empty when none. */
  overview: string;
  /** Raw speed of the timed games, `undefined` before migration 20261207110000. */
  gameSpeed: string | undefined;
};

/** A course as cached: published or not, the caller decides. */
type CachedCourse = PublishedCourse & { status: CourseRow["status"] };

function toCachedCourse(row: CourseRow): CachedCourse {
  return {
    id: row.id,
    title: row.title,
    share_code: row.share_code,
    disabled_games: row.disabled_games,
    overview: row.overview ?? "",
    // Missing until migration 20261207110000: `select("*")` then leaves it out.
    gameSpeed: (row as Partial<CourseRow>).game_speed,
    status: row.status,
  };
}

function published(course: CachedCourse | null): PublishedCourse | null {
  if (!course || course.status !== "published") return null;
  // The status only decides visibility: it does not travel further.
  return {
    id: course.id,
    title: course.title,
    share_code: course.share_code,
    disabled_games: course.disabled_games,
    overview: course.overview,
    gameSpeed: course.gameSpeed,
  };
}

/** Cached lookup of a course by its normalised share code, published or not. */
async function findCourseByShareCode(shareCode: string): Promise<CachedCourse | null> {
  "use cache";
  cacheLife("course");
  // A code matching no course is cached too: creating a course with it invalidates this tag.
  cacheTag(shareCodeCacheTag(shareCode));
  // Every column: game_speed is missing until migration 20261207110000, and naming it would fail.
  const { data, error } = await getSupabaseAdmin()
    .from("courses")
    .select("*")
    .eq("share_code", shareCode)
    .maybeSingle();
  if (error) throw new Error(`Course lookup failed: ${error.message}`);
  if (!data) return null;
  cacheTag(courseCacheTag(data.id));
  return toCachedCourse(data);
}

/** Cached lookup of a course by id, published or not. */
async function findCourseById(courseId: string): Promise<CachedCourse | null> {
  "use cache";
  cacheLife("course");
  cacheTag(courseCacheTag(courseId));
  const { data, error } = await getSupabaseAdmin()
    .from("courses")
    .select("*")
    .eq("id", courseId)
    .maybeSingle();
  if (error) throw new Error(`Course lookup failed: ${error.message}`);
  return data ? toCachedCourse(data) : null;
}

/**
 * Finds a published course by its share code (normalised first). Drafts are
 * treated as unknown so a code cannot be probed before publication.
 *
 * @returns The course, or `null` when none matches.
 * @throws If the database query fails.
 */
export async function getPublishedCourseByShareCode(code: string): Promise<PublishedCourse | null> {
  return published(await findCourseByShareCode(normalizeShareCode(code)));
}

/**
 * Finds a published course by id.
 *
 * @returns The course, or `null` when it is unknown or not published.
 * @throws If the database query fails.
 */
export async function getPublishedCourseById(courseId: string): Promise<PublishedCourse | null> {
  return published(await findCourseById(courseId));
}

/**
 * Every question of a course, answers included. Server side only: callers
 * send questions through `toPublicQuestion`, or after the student answered.
 *
 * @throws If the database query fails.
 */
export async function listCourseQuestions(courseId: string): Promise<QuestionRow[]> {
  "use cache";
  cacheLife("course");
  cacheTag(courseCacheTag(courseId));
  const { data, error } = await getSupabaseAdmin()
    .from("questions")
    .select("*")
    .eq("course_id", courseId);
  if (error) throw new Error(`Questions lookup failed: ${error.message}`);
  return data;
}

/**
 * One question by id, answers included, whatever its course: the caller
 * checks the course. Cached on its own so an answer can be graded without
 * waiting for the run lookup that tells the course.
 *
 * @returns The question, or `null` when unknown.
 * @throws If the database query fails.
 */
export async function getQuestion(questionId: string): Promise<QuestionRow | null> {
  "use cache";
  cacheLife("course");
  const { data, error } = await getSupabaseAdmin()
    .from("questions")
    .select("*")
    .eq("id", questionId)
    .maybeSingle();
  if (error) throw new Error(`Question lookup failed: ${error.message}`);
  // Tagged with its course, whose writes (question edited or deleted) drop the entry.
  if (data) cacheTag(courseCacheTag(data.course_id));
  return data;
}

/**
 * Lessons of a course in reading order.
 *
 * @throws If the database query fails.
 */
export async function listCourseLessons(courseId: string): Promise<Lesson[]> {
  "use cache";
  cacheLife("course");
  cacheTag(courseCacheTag(courseId));
  const { data, error } = await getSupabaseAdmin()
    .from("lessons")
    .select("*")
    .eq("course_id", courseId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Lesson listing failed: ${error.message}`);
  return data.map(rowToLesson);
}

/**
 * One lesson of a course, from the cached list.
 *
 * @returns The lesson, or `null` when the course has no such lesson.
 * @throws If the database query fails.
 */
export async function getCourseLesson(courseId: string, lessonId: string): Promise<Lesson | null> {
  const lessons = await listCourseLessons(courseId);
  return lessons.find((lesson) => lesson.id === lessonId) ?? null;
}

/**
 * Ids of the mini-games a published course offers: not disabled by the
 * teacher and fed by enough questions of the right answer formats.
 *
 * @throws If the database query fails.
 */
export async function listAvailableGameIds(course: PublishedCourse): Promise<GameId[]> {
  const questions = await listCourseQuestions(course.id);
  const counts = countByFormat(questions.map((row) => ({ answerFormat: row.answer_format })));
  return availableGameIds(counts, course.disabled_games);
}
