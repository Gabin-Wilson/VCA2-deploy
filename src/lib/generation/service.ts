import "server-only";

import { randomUUID } from "node:crypto";

import type { AnswerFormatTarget } from "@/lib/config/answers";
import { DOCUMENTS_BUCKET } from "@/lib/config/storage";
import { invalidateCourse } from "@/lib/cache/invalidate";
import { ConfigError } from "@/lib/config/env";
import {
  MAX_DOCUMENT_SIZE_BYTES,
  MAX_DOCUMENTS_PER_COURSE,
  MAX_EXISTING_QUESTIONS_IN_PROMPT,
  MAX_GENERATIONS_PER_COURSE,
} from "@/lib/config/generation";
import { listQuestions } from "@/lib/courses/teacher";
import { MAX_LESSONS_PER_COURSE, MAX_LESSONS_PER_GENERATION } from "@/lib/config/lessons";
import {
  getCourseOverview,
  listLessons,
  nextLessonPosition,
  updateCourseOverview,
} from "@/lib/lessons/service";
import { detectAnswerFormat } from "@/lib/game/answer-format";
import { removeCourseCoverFile } from "@/lib/library/covers";
import type { Difficulty } from "@/lib/game/types";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { DocumentRow } from "@/lib/supabase/types";

import type { DocumentSummary, DocumentUpload, GenerationResult } from "./api";
import { createClaudeClient, type ClaudeGenerationClient } from "./client";
import {
  resolveDocumentType,
  toStorageSafeName,
  type AcceptedDocumentType,
} from "./document-types";
import { prepareModelInput, type SourceDocument } from "./documents";
import { GenerationError } from "./errors";
import { generateQuestions, type GenerationOutput } from "./generate";
import { existingLessonKey, type CourseContext } from "./prompt";

/**
 * Server-side document and generation workflow for one course: signed
 * uploads, document records, and question generation. Callers check the
 * admin access first (`resolveAdminCourse`) and pass the course id.
 */

/** Postgres code of a unique constraint violation. */
const UNIQUE_VIOLATION = "23505";

/** Object name inside a course folder: a UUID, a dash, then a `toStorageSafeName` result. */
const UPLOAD_NAME_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}-[A-Za-z0-9._-]+$/;

/** File metadata announced by the browser before or after an upload. */
export interface DocumentFileInfo {
  fileName: string;
  mimeType: string;
  size: number;
}

function toSummary(row: DocumentRow): DocumentSummary {
  return { id: row.id, fileName: row.file_name, sizeBytes: row.size_bytes };
}

function storage() {
  return getSupabaseAdmin().storage.from(DOCUMENTS_BUCKET);
}

/** Checks the format and size announced for a file. */
function checkFile(info: DocumentFileInfo): AcceptedDocumentType {
  const type = resolveDocumentType(info.fileName, info.mimeType);
  if (!type) {
    throw new GenerationError(
      `Le format du fichier « ${info.fileName} » n'est pas accepté (PDF, Word, PowerPoint, texte, Markdown ou image).`,
      415,
    );
  }
  if (info.size > MAX_DOCUMENT_SIZE_BYTES) throw tooLargeError(info.fileName);
  return type;
}

function tooLargeError(fileName: string): GenerationError {
  const maxMegabytes = Math.floor(MAX_DOCUMENT_SIZE_BYTES / (1024 * 1024));
  return new GenerationError(`Le fichier « ${fileName} » dépasse ${maxMegabytes} Mo.`, 413);
}

/** Counts the documents of a course. */
async function countDocuments(courseId: string): Promise<number> {
  const { count, error } = await getSupabaseAdmin()
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("course_id", courseId);
  if (error) throw new Error(`Document count failed: ${error.message}`);
  return count ?? 0;
}

async function checkDocumentRoom(courseId: string): Promise<void> {
  if ((await countDocuments(courseId)) >= MAX_DOCUMENTS_PER_COURSE) {
    throw new GenerationError(
      `Un cours accepte au plus ${MAX_DOCUMENTS_PER_COURSE} documents. En supprimer un avant d'en ajouter.`,
      409,
    );
  }
}

/** Whether `path` has the exact shape `createDocumentUpload` gives for this course. */
function isUploadPathOf(courseId: string, path: string): boolean {
  const prefix = `${courseId}/`;
  return path.startsWith(prefix) && UPLOAD_NAME_PATTERN.test(path.slice(prefix.length));
}

/**
 * Prepares the upload of a document: checks its format, its size and the
 * course's document count, then creates a signed upload URL. Nothing is
 * recorded until `registerDocument`.
 *
 * @throws {GenerationError} When the file or the course cap is refused.
 */
export async function createDocumentUpload(
  courseId: string,
  info: DocumentFileInfo,
): Promise<DocumentUpload> {
  const type = checkFile(info);
  await checkDocumentRoom(courseId);
  const path = `${courseId}/${randomUUID()}-${toStorageSafeName(info.fileName)}`;
  const { data, error } = await storage().createSignedUploadUrl(path);
  if (error) throw new Error(`Signed upload URL failed: ${error.message}`);
  return { path: data.path, token: data.token, signedUrl: data.signedUrl, mimeType: type.mimeType };
}

/**
 * Records a document uploaded through `createDocumentUpload`. The path must
 * belong to the course, and the stored object's real size is checked: the
 * signed URL does not limit it, so an oversized object is deleted.
 *
 * @throws {GenerationError} When the path, the file or the course cap is refused.
 */
export async function registerDocument(
  courseId: string,
  info: DocumentFileInfo & { path: string },
): Promise<DocumentSummary> {
  if (!isUploadPathOf(courseId, info.path)) {
    throw new GenerationError("Chemin de document invalide.", 400);
  }
  const type = checkFile(info);

  const { data: object, error: infoError } = await storage().info(info.path);
  if (infoError || !object) {
    throw new GenerationError("Le fichier n'a pas été reçu. Le déposer à nouveau.", 404, infoError);
  }
  const size = object.size ?? info.size;
  if (size > MAX_DOCUMENT_SIZE_BYTES) {
    await removeObjects([info.path]);
    throw tooLargeError(info.fileName);
  }

  try {
    await checkDocumentRoom(courseId);
  } catch (error) {
    await removeObjects([info.path]);
    throw error;
  }
  const { data, error } = await getSupabaseAdmin()
    .from("documents")
    .insert({
      course_id: courseId,
      storage_path: info.path,
      file_name: info.fileName,
      mime_type: type.mimeType,
      size_bytes: size,
    })
    .select("*")
    .single();
  if (error?.code === UNIQUE_VIOLATION) {
    throw new GenerationError("Ce document est déjà enregistré.", 409, error);
  }
  if (error) throw new Error(`Document insert failed: ${error.message}`);
  return toSummary(data);
}

/** Deletes storage objects, logging failures: an orphan file is harmless. */
async function removeObjects(paths: string[]): Promise<void> {
  const { error } = await storage().remove(paths);
  if (error) console.error("Document storage removal failed:", error.message);
}

/**
 * Deletes a whole course: its row, which takes along everything stored with it
 * (questions, lessons, documents, players, runs, answers, scores: every foreign
 * key cascades), then its document files, which the database does not hold.
 * Its cover image (`coverPath`) goes too. Courses duplicated from it keep living, without their origin link.
 *
 * @throws If the database delete fails; a file left in storage is only logged.
 */
export async function deleteCourseWithFiles(
  courseId: string,
  coverPath?: string | null,
): Promise<void> {
  const db = getSupabaseAdmin();
  // Read the file paths first: the cascade removes their records with the course.
  const { data: documents, error: listError } = await db
    .from("documents")
    .select("storage_path")
    .eq("course_id", courseId);
  if (listError) throw new Error(`Documents lookup failed: ${listError.message}`);
  const { error } = await db.from("courses").delete().eq("id", courseId);
  if (error) throw new Error(`Course delete failed: ${error.message}`);
  invalidateCourse(courseId);
  if (documents.length > 0) await removeObjects(documents.map((row) => row.storage_path));
  await removeCourseCoverFile(coverPath);
}

/**
 * Deletes a document of the course: its record, then its stored file.
 * Questions already generated from it are kept.
 *
 * @throws {GenerationError} 404 when the document is not in this course.
 */
export async function deleteDocument(courseId: string, documentId: string): Promise<void> {
  const { data, error } = await getSupabaseAdmin()
    .from("documents")
    .delete()
    .eq("id", documentId)
    .eq("course_id", courseId)
    .select("storage_path");
  if (error) throw new Error(`Document delete failed: ${error.message}`);
  if (!data || data.length === 0) {
    throw new GenerationError("Document introuvable.", 404);
  }
  await removeObjects(data.map((row) => row.storage_path));
}

/**
 * Lists the documents of a course, oldest first.
 *
 * @throws If the database query fails.
 */
export async function listDocuments(courseId: string): Promise<DocumentRow[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("documents")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Document list failed: ${error.message}`);
  return data;
}

/**
 * Lists the documents of a course in the shape expected by the teacher
 * panel (`initialDocuments` of `GenerationPanel`).
 *
 * @throws If the database query fails.
 */
export async function listDocumentsForPanel(courseId: string): Promise<DocumentSummary[]> {
  return (await listDocuments(courseId)).map(toSummary);
}

async function downloadDocument(row: DocumentRow): Promise<SourceDocument> {
  const { data, error } = await storage().download(row.storage_path);
  if (error || !data) {
    throw new GenerationError(
      `Le fichier « ${row.file_name} » est introuvable. Le supprimer puis le déposer à nouveau.`,
      404,
      error,
    );
  }
  return {
    fileName: row.file_name,
    mimeType: row.mime_type,
    data: new Uint8Array(await data.arrayBuffer()),
  };
}

function claudeClientOrThrow(): ClaudeGenerationClient {
  try {
    return createClaudeClient();
  } catch (error) {
    if (error instanceof ConfigError) {
      throw new GenerationError(
        "La génération IA n'est pas configurée sur ce serveur.",
        503,
        error,
      );
    }
    throw error;
  }
}

/**
 * Takes one of the course's generation slots, atomically. The slot is spent
 * for good, even if the Claude API call then fails: the call is what costs money.
 *
 * @throws {GenerationError} 429 when the course reached `MAX_GENERATIONS_PER_COURSE`.
 */
async function claimGenerationSlot(courseId: string): Promise<void> {
  const { data, error } = await getSupabaseAdmin().rpc("claim_generation_slot", {
    p_course_id: courseId,
    p_max: MAX_GENERATIONS_PER_COURSE,
  });
  if (error) throw new Error(`Generation slot claim failed: ${error.message}`);
  if (!data) throw new GenerationError("Limite de générations atteinte pour ce cours", 429);
}

/**
 * What the model needs to know about the course: its lessons, keyed `E1`,
 * `E2`… so questions can reuse them, its questions so they are not written
 * again, and whether it still lacks an overview.
 *
 * @returns The context and the lesson id behind each key.
 */
async function loadCourseContext(
  courseId: string,
  answerFormatTarget: AnswerFormatTarget | undefined,
  difficulties: readonly Difficulty[] | undefined,
): Promise<{ context: CourseContext; lessonIds: Map<string, string> }> {
  const [lessons, overview, questions] = await Promise.all([
    listLessons(courseId),
    getCourseOverview(courseId),
    listQuestions(courseId),
  ]);
  const lessonIds = new Map<string, string>();
  const existingLessons = lessons.map((lesson, index) => {
    const key = existingLessonKey(index);
    lessonIds.set(key, lesson.id);
    return { key, title: lesson.title };
  });
  return {
    context: {
      existingLessons,
      // The most recent ones when there are too many: the latest generations are the likeliest to be repeated.
      existingQuestions: questions
        .toSorted((a, b) => a.created_at.localeCompare(b.created_at))
        .slice(-MAX_EXISTING_QUESTIONS_IN_PROMPT)
        .map((question) => question.prompt),
      needsOverview: overview.trim().length === 0,
      maxNewLessons: Math.max(
        0,
        Math.min(MAX_LESSONS_PER_GENERATION, MAX_LESSONS_PER_COURSE - lessons.length),
      ),
      answerFormatTarget,
      difficulties,
    },
    lessonIds,
  };
}

/**
 * Stores the new lessons after the existing ones and adds their ids to
 * `lessonIds`, under the keys the model gave them.
 *
 * @returns Ids of the stored lessons, to remove them if the questions fail.
 */
async function storeNewLessons(
  courseId: string,
  output: GenerationOutput,
  lessonIds: Map<string, string>,
): Promise<string[]> {
  if (output.lessons.length === 0) return [];
  const firstPosition = await nextLessonPosition(courseId);
  const { data, error } = await getSupabaseAdmin()
    .from("lessons")
    .insert(
      output.lessons.map((lesson, index) => ({
        course_id: courseId,
        title: lesson.title,
        summary: lesson.summary,
        key_points: lesson.keyPoints,
        example: lesson.example,
        pitfall: lesson.pitfall,
        position: firstPosition + index,
      })),
    )
    .select("id, position");
  if (error) {
    throw new GenerationError(
      "Les fiches de cours ont été générées mais n'ont pas pu être enregistrées. Réessayer.",
      500,
      error,
    );
  }
  // Rows come back in any order: the position tells which lesson each one is.
  for (const row of data) {
    const lesson = output.lessons[row.position - firstPosition];
    if (lesson) lessonIds.set(lesson.key, row.id);
  }
  return data.map((row) => row.id);
}

/**
 * Generates questions, the lessons they check and the course overview from
 * the course documents and the pasted text, then adds them to the course.
 * Existing questions and lessons and the course status are left untouched,
 * so a failure never loses anything; a teacher-written overview is never
 * replaced. Each call uses one of the course's `MAX_GENERATIONS_PER_COURSE`
 * generations.
 *
 * @param courseId - Course checked by the caller.
 * @param options - Questions requested, optional pasted text and topic, answer format target and difficulty levels.
 * @throws {GenerationError} With a French message for the teacher, 429 when the
 *   course has no generation left.
 */
export async function runGeneration(
  courseId: string,
  options: {
    count: number;
    pastedText?: string;
    topic?: string;
    answerFormatTarget?: AnswerFormatTarget;
    difficulties?: readonly Difficulty[];
  },
): Promise<GenerationResult> {
  // Fail fast on a missing key, before downloading anything.
  const { client, model } = claudeClientOrThrow();

  const rows = await listDocuments(courseId);
  const documents = await Promise.all(rows.map(downloadDocument));
  const input = await prepareModelInput({
    documents,
    pastedText: options.pastedText,
    topic: options.topic,
  });
  const { context, lessonIds } = await loadCourseContext(
    courseId,
    options.answerFormatTarget,
    options.difficulties,
  );
  // After the input checks, so an empty request does not spend a slot, and
  // before the only call that costs money.
  await claimGenerationSlot(courseId);
  const output = await generateQuestions({
    client,
    model,
    inputs: input.parts,
    count: options.count,
    context: { ...context, hasMaterial: input.hasMaterial },
  });

  const newLessonIds = await storeNewLessons(courseId, output, lessonIds);

  const { error } = await getSupabaseAdmin()
    .from("questions")
    .insert(
      output.questions.map((question) => ({
        course_id: courseId,
        prompt: question.prompt,
        choices: question.choices,
        correct_index: question.correctIndex,
        explanation: question.explanation,
        choice_explanations: question.choiceExplanations,
        answer_format: detectAnswerFormat(question.choices),
        difficulty: question.difficulty,
        lesson_id: question.lessonKey === null ? null : (lessonIds.get(question.lessonKey) ?? null),
      })),
    );
  if (error) {
    // Lessons without their questions would only confuse the teacher.
    if (newLessonIds.length > 0) {
      await getSupabaseAdmin().from("lessons").delete().in("id", newLessonIds);
      invalidateCourse(courseId);
    }
    throw new GenerationError(
      "Les questions ont été générées mais n'ont pas pu être enregistrées. Réessayer.",
      500,
      error,
    );
  }

  // New questions and lessons: students must get them on their next run.
  invalidateCourse(courseId);

  let overviewSaved = false;
  if (output.overview) {
    try {
      await updateCourseOverview(courseId, output.overview);
      overviewSaved = true;
    } catch (overviewError) {
      // The questions are stored: a missing overview is not worth failing for.
      console.error("Overview update failed", overviewError);
    }
  }

  return {
    inserted: output.questions.length,
    rejected: output.rejected,
    truncated: input.truncated,
    lessonsInserted: newLessonIds.length,
    overviewSaved,
  };
}
