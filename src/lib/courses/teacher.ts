import "server-only";

import { invalidateCourse, invalidateShareCode } from "@/lib/cache/invalidate";
import { SHARE_CODE_MAX_ATTEMPTS } from "@/lib/config/courses";
import type { GameSpeed } from "@/lib/config/game";
import { detectAnswerFormat } from "@/lib/game/answer-format";
import { generateSecretToken, generateShareCode, hashToken } from "@/lib/security/tokens";
import { isMissingNamedColumnError } from "@/lib/supabase/missing-schema";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { CourseRow, QuestionRow } from "@/lib/supabase/types";

import type { QuestionInput } from "./schemas";

/** Postgres error code for a unique constraint violation. */
const UNIQUE_VIOLATION = "23505";

/**
 * Creates a course in draft status, owned by a teacher account. Its admin
 * token is random and never shown: the course is managed through the
 * account only (ADR 0008).
 *
 * @param title - Validated course title.
 * @param ownerId - Id of the signed-in account.
 * @returns The new course.
 * @throws If the insert fails, or no free share code is found after the configured attempts.
 */
export async function createCourse(title: string, ownerId: string): Promise<CourseRow> {
  for (let attempt = 0; attempt < SHARE_CODE_MAX_ATTEMPTS; attempt += 1) {
    const { data, error } = await getSupabaseAdmin()
      .from("courses")
      .insert({
        title,
        share_code: generateShareCode(),
        admin_token_hash: hashToken(generateSecretToken()),
        owner_id: ownerId,
      })
      .select("*")
      .single();
    if (!error) {
      invalidateShareCode(data.share_code);
      return data;
    }
    // A taken share code is the only collision worth retrying with a new one.
    if (error.code !== UNIQUE_VIOLATION) {
      throw new Error(`Course creation failed: ${error.message}`);
    }
  }
  throw new Error("Course creation failed: no free share code found");
}

/** A course in the owner's list. */
export type OwnedCourse = Pick<
  CourseRow,
  "id" | "title" | "subject" | "status" | "visibility" | "forked_from" | "created_at" | "cover_path"
>;

/**
 * Lists the courses of an account, newest first.
 *
 * @throws If the query fails.
 */
export async function listOwnedCourses(accountId: string): Promise<OwnedCourse[]> {
  const columns = "id, title, subject, status, visibility, forked_from, created_at";
  const query = (select: string) =>
    getSupabaseAdmin()
      .from("courses")
      .select(select)
      .eq("owner_id", accountId)
      .order("created_at", { ascending: false })
      .returns<OwnedCourse[]>();
  let { data, error } = await query(`${columns}, cover_path`);
  // The database predates the covers migration: list without covers. Remove
  // once 20261208110000 is applied everywhere.
  if (isMissingNamedColumnError(error, "cover_path")) {
    ({ data, error } = await query(columns));
    data = data?.map((course) => ({ ...course, cover_path: null })) ?? null;
  }
  if (error) throw new Error(`Course listing failed: ${error.message}`);
  return data ?? [];
}

/**
 * Lists the questions of a course, easiest first, then oldest first.
 *
 * @throws If the query fails.
 */
export async function listQuestions(courseId: string): Promise<QuestionRow[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("questions")
    .select("*")
    .eq("course_id", courseId)
    .order("difficulty", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Question listing failed: ${error.message}`);
  return data;
}

/**
 * Adds a validated question to a course.
 *
 * @throws If the insert fails.
 */
export async function addQuestion(courseId: string, input: QuestionInput): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("questions")
    .insert({
      course_id: courseId,
      prompt: input.prompt,
      choices: input.choices,
      correct_index: input.correctIndex,
      explanation: input.explanation,
      difficulty: input.difficulty,
      lesson_id: input.lessonId,
      choice_explanations: input.choiceExplanations,
      answer_format: detectAnswerFormat(input.choices),
    });
  if (error) throw new Error(`Question creation failed: ${error.message}`);
  invalidateCourse(courseId);
}

/**
 * Replaces the content of a question. The query is scoped by course, so a
 * question of another course is never touched.
 *
 * @returns `false` when the course has no such question.
 * @throws If the update fails.
 */
export async function updateQuestion(
  courseId: string,
  questionId: string,
  input: QuestionInput,
): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("questions")
    .update({
      prompt: input.prompt,
      choices: input.choices,
      correct_index: input.correctIndex,
      explanation: input.explanation,
      difficulty: input.difficulty,
      lesson_id: input.lessonId,
      choice_explanations: input.choiceExplanations,
      answer_format: detectAnswerFormat(input.choices),
    })
    .eq("id", questionId)
    .eq("course_id", courseId)
    .select("id");
  if (error) throw new Error(`Question update failed: ${error.message}`);
  invalidateCourse(courseId);
  return data.length > 0;
}

/**
 * Deletes a question, scoped by course.
 *
 * @returns `false` when the course has no such question.
 * @throws If the delete fails.
 */
export async function deleteQuestion(courseId: string, questionId: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("questions")
    .delete()
    .eq("id", questionId)
    .eq("course_id", courseId)
    .select("id");
  if (error) throw new Error(`Question deletion failed: ${error.message}`);
  invalidateCourse(courseId);
  return data.length > 0;
}

/**
 * Publishes or unpublishes a course. Publishing is refused when the course
 * has no question, because students would have nothing to play.
 *
 * @returns `"ok"` when the status changed, `"no-questions"` when publishing was refused.
 * @throws If a query fails.
 */
export async function setCourseStatus(
  courseId: string,
  status: CourseRow["status"],
): Promise<"ok" | "no-questions"> {
  const db = getSupabaseAdmin();
  if (status === "published") {
    const { count, error } = await db
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("course_id", courseId);
    if (error) throw new Error(`Question count failed: ${error.message}`);
    if (!count) return "no-questions";
  }
  const { error } = await db.from("courses").update({ status }).eq("id", courseId);
  if (error) throw new Error(`Course status update failed: ${error.message}`);
  invalidateCourse(courseId);
  return "ok";
}

/**
 * Replaces the mini-games hidden from the students of a course.
 *
 * @param disabledGames - Validated game ids (see `disabledGamesSchema`).
 * @throws If the update fails.
 */
export async function setDisabledGames(courseId: string, disabledGames: string[]): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("courses")
    .update({ disabled_games: disabledGames })
    .eq("id", courseId);
  if (error) throw new Error(`Disabled games update failed: ${error.message}`);
  invalidateCourse(courseId);
}

/**
 * Sets the speed of the timed games of a course.
 *
 * @param speed - Validated speed (see `gameSpeedSchema`).
 * @throws If the update fails, for instance before migration 20261207110000.
 */
export async function setGameSpeed(courseId: string, speed: GameSpeed): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("courses")
    .update({ game_speed: speed })
    .eq("id", courseId);
  if (error) throw new Error(`Game speed update failed: ${error.message}`);
  invalidateCourse(courseId);
}
