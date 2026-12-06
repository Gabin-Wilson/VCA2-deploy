"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { COURSE_DELETED_PARAM, TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { CHOICES_PER_QUESTION } from "@/lib/config/generation";
import { resolveAdminCourse } from "@/lib/courses/admin";
import { ADMIN_ACCESS_FIELDS } from "@/lib/courses/admin-access";
import type { ActionState, LessonFormValues, QuestionFormValues } from "@/lib/courses/action-state";
import { GAME_IDS } from "@/lib/config/game";
import { disabledGamesSchema, gameSpeedSchema, questionInputSchema } from "@/lib/courses/schemas";
import {
  lessonIdSchema,
  lessonInputSchema,
  overviewSchema,
  splitKeyPoints,
} from "@/lib/lessons/schemas";
import {
  addLesson,
  deleteLesson,
  getLesson,
  updateCourseOverview,
  updateLesson,
} from "@/lib/lessons/service";
import {
  addQuestion,
  deleteQuestion,
  setCourseStatus,
  setDisabledGames,
  setGameSpeed,
  updateQuestion,
} from "@/lib/courses/teacher";
import { deleteCourseWithFiles } from "@/lib/generation/service";
import { setCourseVisibility } from "@/lib/library/service";
import type { CourseRow } from "@/lib/supabase/types";

const GENERIC_ERROR = "Une erreur est survenue. Réessaie dans un instant.";
const FORBIDDEN_ERROR = "Accès refusé : lien invalide ou session expirée.";
const MISSING_QUESTION_ERROR = "Cette question n'existe plus.";
const MISSING_LESSON_ERROR = "Cette notion n'existe plus.";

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
    lessonId: text(formData, "lessonId"),
    choiceExplanations: Array.from({ length: CHOICES_PER_QUESTION }, (_, i) =>
      text(formData, `choiceExplanation${i}`),
    ),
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
    // Level 0 is valid, so an empty field must not read as 0 here either.
    difficulty: values.difficulty === "" ? Number.NaN : Number(values.difficulty),
    lessonId: values.lessonId === "" ? null : values.lessonId,
    choiceExplanations: values.choiceExplanations,
  });
  if (!parsed.success)
    return { ok: false, state: { error: parsed.error.issues[0].message, values } };
  return { ok: true, data: parsed.data };
}

/**
 * Parses the question form and checks that its lesson, if any, belongs to
 * the course: the form is plain POST data, any id could be sent.
 */
async function parseQuestionFormFor(courseId: string, formData: FormData): Promise<Parsed> {
  const parsed = parseQuestionForm(formData);
  if (!parsed.ok || parsed.data.lessonId === null) return parsed;
  if (!(await getLesson(courseId, parsed.data.lessonId))) {
    return {
      ok: false,
      state: { error: MISSING_LESSON_ERROR, values: readQuestionForm(formData) },
    };
  }
  return parsed;
}

/** Adds a question to the course controlled by the submitted admin access. */
export async function addQuestionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const parsed = await parseQuestionFormFor(course.id, formData);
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
    const parsed = await parseQuestionFormFor(course.id, formData);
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

/**
 * "Enregistrer" of the publication box: publishes the course (students can
 * join with its code) and, for a course owned by an account, shows it in the
 * public library or hides it (`public` checkbox). A public course needs a
 * subject and a level, chosen in the library tab: without them nothing changes.
 */
export async function saveCourseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    // Only an owned course can be listed: a course managed by its admin link stays private.
    const wantsPublic = course.owner_id !== null && formData.get("public") === "on";
    if (wantsPublic && (!course.subject || !course.level)) {
      return {
        error:
          "Pour rendre le cours public, choisis d'abord sa matière et son niveau dans l'onglet « Bibliothèque ».",
      };
    }
    const result = await setCourseStatus(course.id, "published");
    if (result === "no-questions") {
      return { error: "Ajoute au moins une question avant d'enregistrer le cours." };
    }
    if (course.owner_id !== null) {
      await setCourseVisibility(course.id, wantsPublic ? "public" : "private");
    }
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("saveCourseAction failed", error);
    return { error: GENERIC_ERROR };
  }
}

function readLessonForm(formData: FormData): LessonFormValues {
  return {
    title: text(formData, "title"),
    summary: text(formData, "summary"),
    keyPoints: text(formData, "keyPoints"),
    example: text(formData, "example"),
    pitfall: text(formData, "pitfall"),
  };
}

type ParsedLesson =
  | { ok: true; data: ReturnType<typeof lessonInputSchema.parse> }
  | { ok: false; state: ActionState<LessonFormValues> };

function parseLessonForm(formData: FormData): ParsedLesson {
  const values = readLessonForm(formData);
  const parsed = lessonInputSchema.safeParse({
    ...values,
    keyPoints: splitKeyPoints(values.keyPoints),
  });
  if (!parsed.success) {
    return { ok: false, state: { error: parsed.error.issues[0].message, values } };
  }
  return { ok: true, data: parsed.data };
}

/** The `lessonId` field when it is a uuid, else `null` (treated as a missing lesson). */
function lessonIdField(formData: FormData): string | null {
  const parsed = lessonIdSchema.safeParse(text(formData, "lessonId"));
  return parsed.success ? parsed.data : null;
}

/** Adds a hand-written lesson at the end of the course. */
export async function addLessonAction(
  _previous: ActionState<LessonFormValues>,
  formData: FormData,
): Promise<ActionState<LessonFormValues>> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const parsed = parseLessonForm(formData);
    if (!parsed.ok) return parsed.state;
    await addLesson(course.id, parsed.data);
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("addLessonAction failed", error);
    return { error: GENERIC_ERROR, values: readLessonForm(formData) };
  }
}

/** Updates the lesson named by the `lessonId` field. */
export async function updateLessonAction(
  _previous: ActionState<LessonFormValues>,
  formData: FormData,
): Promise<ActionState<LessonFormValues>> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const parsed = parseLessonForm(formData);
    if (!parsed.ok) return parsed.state;
    const lessonId = lessonIdField(formData);
    if (!lessonId || !(await updateLesson(course.id, lessonId, parsed.data))) {
      return { error: MISSING_LESSON_ERROR };
    }
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("updateLessonAction failed", error);
    return { error: GENERIC_ERROR, values: readLessonForm(formData) };
  }
}

/** Deletes the lesson named by the `lessonId` field; its questions stay, without a lesson. */
export async function deleteLessonAction(
  _previous: ActionState<LessonFormValues>,
  formData: FormData,
): Promise<ActionState<LessonFormValues>> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const lessonId = lessonIdField(formData);
    if (!lessonId || !(await deleteLesson(course.id, lessonId))) {
      return { error: MISSING_LESSON_ERROR };
    }
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("deleteLessonAction failed", error);
    return { error: GENERIC_ERROR };
  }
}

/** Replaces the course overview with the `overview` field (empty clears it). */
export async function updateOverviewAction(
  _previous: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const parsed = overviewSchema.safeParse(text(formData, "overview"));
    if (!parsed.success) {
      return { error: parsed.error.issues[0].message, values: text(formData, "overview") };
    }
    await updateCourseOverview(course.id, parsed.data);
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("updateOverviewAction failed", error);
    return { error: GENERIC_ERROR, values: text(formData, "overview") };
  }
}

/**
 * Saves which mini-games students are offered. The form lists the games left
 * checked (`offeredGame`); the others are stored as hidden.
 */
export async function updateDisabledGamesAction(
  _previous: ActionState<string[]>,
  formData: FormData,
): Promise<ActionState<string[]>> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const offered = formData.getAll("offeredGame");
    const parsed = disabledGamesSchema.safeParse(GAME_IDS.filter((id) => !offered.includes(id)));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    await setDisabledGames(course.id, parsed.data);
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("updateDisabledGamesAction failed", error);
    return { error: GENERIC_ERROR };
  }
}

/** Error shown when the database lacks the speed column (migration not applied yet). */
const SPEED_UNAVAILABLE_ERROR =
  "La vitesse des jeux n'est pas encore disponible : la base de données doit être mise à jour.";

/** Saves the speed of the timed games (`gameSpeed`: one of `GAME_SPEEDS`). */
export async function updateGameSpeedAction(
  _previous: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  try {
    const course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    const parsed = gameSpeedSchema.safeParse(formData.get("gameSpeed"));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    // The course row has no speed before migration 20261207110000.
    if (!("game_speed" in course)) return { error: SPEED_UNAVAILABLE_ERROR };
    await setGameSpeed(course.id, parsed.data);
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("updateGameSpeedAction failed", error);
    return { error: GENERIC_ERROR };
  }
}

/**
 * Deletes the course for good, with everything in it, then leaves the page:
 * to the teacher's courses for an owned course, to the home page for a course
 * managed by its admin link (the link no longer leads anywhere).
 */
export async function deleteCourseAction(
  _previous: ActionState<string>,
  formData: FormData,
): Promise<ActionState<string>> {
  let course: CourseRow | null;
  try {
    course = await authorize(formData);
    if (!course) return { error: FORBIDDEN_ERROR };
    await deleteCourseWithFiles(course.id, course.cover_path);
  } catch (error) {
    console.error("deleteCourseAction failed", error);
    return { error: GENERIC_ERROR };
  }
  // Outside the try: redirect() works by throwing.
  redirect(course.owner_id ? `${TEACHER_HOME_PATH}?${COURSE_DELETED_PARAM}=1` : "/");
}
