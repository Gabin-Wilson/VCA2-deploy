import "server-only";

import { invalidateCourse } from "@/lib/cache/invalidate";
import { getSupabaseAdmin } from "@/lib/supabase/server";

import { rowToLesson } from "./mappers";
import type { LessonInput } from "./schemas";
import type { Lesson } from "./types";

/**
 * Server-side reads and writes of the course lessons and overview, read fresh
 * for the teacher. Callers check access first (`resolveAdminCourse`). Students
 * read the cached copies of `src/lib/courses/public.ts`, which every write
 * here invalidates.
 */

/**
 * Lists the lessons of a course in reading order.
 *
 * @throws If the query fails.
 */
export async function listLessons(courseId: string): Promise<Lesson[]> {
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
 * Reads one lesson, scoped by course so a lesson of another course is never
 * returned. `lessonId` must already be a valid uuid (`lessonIdSchema`).
 *
 * @returns The lesson, or `null` when the course has no such lesson.
 * @throws If the query fails.
 */
export async function getLesson(courseId: string, lessonId: string): Promise<Lesson | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("lessons")
    .select("*")
    .eq("id", lessonId)
    .eq("course_id", courseId)
    .maybeSingle();
  if (error) throw new Error(`Lesson lookup failed: ${error.message}`);
  return data ? rowToLesson(data) : null;
}

/**
 * Reads the overview of a course.
 *
 * @throws If the query fails.
 */
export async function getCourseOverview(courseId: string): Promise<string> {
  const { data, error } = await getSupabaseAdmin()
    .from("courses")
    .select("overview")
    .eq("id", courseId)
    .maybeSingle();
  if (error) throw new Error(`Overview lookup failed: ${error.message}`);
  return data?.overview ?? "";
}

/**
 * Replaces the overview of a course.
 *
 * @throws If the update fails.
 */
export async function updateCourseOverview(courseId: string, overview: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("courses")
    .update({ overview })
    .eq("id", courseId);
  if (error) throw new Error(`Overview update failed: ${error.message}`);
  invalidateCourse(courseId);
}

/** Next free position in a course: lessons added later come last. */
export async function nextLessonPosition(courseId: string): Promise<number> {
  const { data, error } = await getSupabaseAdmin()
    .from("lessons")
    .select("position")
    .eq("course_id", courseId)
    .order("position", { ascending: false })
    .limit(1);
  if (error) throw new Error(`Lesson position lookup failed: ${error.message}`);
  return data.length > 0 ? data[0].position + 1 : 0;
}

function toColumns(input: LessonInput) {
  return {
    title: input.title,
    summary: input.summary,
    key_points: input.keyPoints,
    example: input.example,
    pitfall: input.pitfall,
  };
}

/**
 * Adds a lesson at the end of the course.
 *
 * @throws If the insert fails.
 */
export async function addLesson(courseId: string, input: LessonInput): Promise<void> {
  const position = await nextLessonPosition(courseId);
  const { error } = await getSupabaseAdmin()
    .from("lessons")
    .insert({ course_id: courseId, position, ...toColumns(input) });
  if (error) throw new Error(`Lesson creation failed: ${error.message}`);
  invalidateCourse(courseId);
}

/**
 * Replaces the content of a lesson, scoped by course.
 *
 * @returns `false` when the course has no such lesson.
 * @throws If the update fails.
 */
export async function updateLesson(
  courseId: string,
  lessonId: string,
  input: LessonInput,
): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("lessons")
    .update(toColumns(input))
    .eq("id", lessonId)
    .eq("course_id", courseId)
    .select("id");
  if (error) throw new Error(`Lesson update failed: ${error.message}`);
  invalidateCourse(courseId);
  return data.length > 0;
}

/**
 * Deletes a lesson, scoped by course. Its questions stay, without a lesson
 * (the foreign key clears `lesson_id`).
 *
 * @returns `false` when the course has no such lesson.
 * @throws If the delete fails.
 */
export async function deleteLesson(courseId: string, lessonId: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("lessons")
    .delete()
    .eq("id", lessonId)
    .eq("course_id", courseId)
    .select("id");
  if (error) throw new Error(`Lesson deletion failed: ${error.message}`);
  invalidateCourse(courseId);
  return data.length > 0;
}
