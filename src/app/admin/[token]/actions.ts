"use server";

import { refresh } from "next/cache";

import { CHOICES_PER_QUESTION } from "@/lib/config/generation";
import { resolveAdminCourse } from "@/lib/courses/admin";
import { ADMIN_ACCESS_FIELDS } from "@/lib/courses/admin-access";
import type { ActionState, QuestionFormValues } from "@/lib/courses/action-state";
import { questionInputSchema } from "@/lib/courses/schemas";
import {
  addQuestion,
  deleteQuestion,
  setCourseStatus,
  updateQuestion,
} from "@/lib/courses/teacher";
import type { CourseRow } from "@/lib/supabase/types";

const GENERIC_ERROR = "Une erreur est survenue. Réessaie dans un instant.";
const FORBIDDEN_ERROR = "Accès refusé : lien invalide ou session expirée.";
const MISSING_QUESTION_ERROR = "Cette question n'existe plus.";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Every action re-checks the admin access (token, or owner session and
 * course id): server actions are plain POST endpoints, so the page having
 * required it proves nothing.
 */
async function authorize(formData: FormData): Promise<CourseRow | null> {
  return resolveAdminCourse({
    token: text(formData, ADMIN_ACCESS_FIELDS.token),
    courseId: text(formData, ADMIN_ACCESS_FIELDS.courseId),
  });
}

function readQuestionForm(formData: FormData): QuestionFormValues {
  return {
    prompt: text(formData, "prompt"),
    choices: Array.from({ length: CHOICES_PER_QUESTION }, (_, i) => text(formData, `choice${i}`)),
    correctIndex: text(formData, "correctIndex"),
    explanation: text(formData, "explanation"),
    difficulty: text(formData, "difficulty"),
  };
}

type Parsed =
  | { ok: true; data: ReturnType<typeof questionInputSchema.parse> }
  | { ok: false; state: ActionState };

function parseQuestionForm(formData: FormData): Parsed {
  const values = readQuestionForm(formData);
  const parsed = questionInputSchema.safeParse({
    prompt: values.prompt,
    choices: values.choices,
    // An unchecked radio group yields "", which Number() would read as 0.
    correctIndex: values.correctIndex === "" ? Number.NaN : Number(values.correctIndex),
    explanation: values.explanation,
    difficulty: Number(values.difficulty),
  });
  if (!parsed.success)
    return { ok: false, state: { error: parsed.error.issues[0].message, values } };
  return { ok: true, data: parsed.data };
}

/** Adds a question to the course controlled by the submitted admin access. */
export async function addQuestionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const parsed = parseQuestionForm(formData);
    if (!parsed.ok) return parsed.state;
    await addQuestion(course.id, parsed.data);
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("addQuestionAction failed", error);
    return { error: GENERIC_ERROR, values: readQuestionForm(formData) };
  }
}

/** Updates the question named by the `questionId` field. */
export async function updateQuestionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const parsed = parseQuestionForm(formData);
    if (!parsed.ok) return parsed.state;
    const found = await updateQuestion(course.id, text(formData, "questionId"), parsed.data);
    if (!found) return { error: MISSING_QUESTION_ERROR };
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("updateQuestionAction failed", error);
    return { error: GENERIC_ERROR, values: readQuestionForm(formData) };
  }
}

/** Deletes the question named by the `questionId` field. */
export async function deleteQuestionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const found = await deleteQuestion(course.id, text(formData, "questionId"));
    if (!found) return { error: MISSING_QUESTION_ERROR };
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("deleteQuestionAction failed", error);
    return { error: GENERIC_ERROR };
  }
}

/** Publishes or unpublishes the course, according to the `status` field. */
export async function setStatusAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const status = text(formData, "status");
    if (status !== "draft" && status !== "published") return { error: GENERIC_ERROR };
    const result = await setCourseStatus(course.id, status);
    if (result === "no-questions") {
      return { error: "Ajoute au moins une question avant de publier le cours." };
    }
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("setStatusAction failed", error);
    return { error: GENERIC_ERROR };
  }
}
