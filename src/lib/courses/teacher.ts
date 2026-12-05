import "server-only";

import { SHARE_CODE_MAX_ATTEMPTS } from "@/lib/config/courses";
import { generateSecretToken, generateShareCode, hashToken } from "@/lib/security/tokens";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { CourseRow, QuestionRow } from "@/lib/supabase/types";

import type { QuestionInput } from "./schemas";

/** Postgres error code for a unique constraint violation. */
const UNIQUE_VIOLATION = "23505";

/**
 * Creates a course in draft status. The raw admin token is returned once and
 * never stored: only its hash is, so the teacher must keep the admin link.
 *
 * @param title - Validated course title.
 * @returns The new course and the raw admin token to put in the admin link.
 * @throws If the insert fails, or no free share code is found after the configured attempts.
 */
export async function createCourse(
  title: string,
): Promise<{ course: CourseRow; adminToken: string }> {
  const adminToken = generateSecretToken();
  for (let attempt = 0; attempt < SHARE_CODE_MAX_ATTEMPTS; attempt += 1) {
    const { data, error } = await getSupabaseAdmin()
      .from("courses")
      .insert({
        title,
        share_code: generateShareCode(),
        admin_token_hash: hashToken(adminToken),
      })
      .select("*")
      .single();
    if (!error) return { course: data, adminToken };
    // A taken share code is the only collision worth retrying with a new one.
    if (error.code !== UNIQUE_VIOLATION) {
      throw new Error(`Course creation failed: ${error.message}`);
    }
  }
  throw new Error("Course creation failed: no free share code found");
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
  const { error } = await getSupabaseAdmin().from("questions").insert({
    course_id: courseId,
    prompt: input.prompt,
    choices: input.choices,
    correct_index: input.correctIndex,
    explanation: input.explanation,
    difficulty: input.difficulty,
  });
  if (error) throw new Error(`Question creation failed: ${error.message}`);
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
    })
    .eq("id", questionId)
    .eq("course_id", courseId)
    .select("id");
  if (error) throw new Error(`Question update failed: ${error.message}`);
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
  return "ok";
}
