import "server-only";

import { randomUUID } from "node:crypto";

import { invalidateCourse } from "@/lib/cache/invalidate";
import { COVER_MIME_TYPES, COVERS_BUCKET, MAX_COVER_SIZE_BYTES } from "@/lib/config/storage";
import { GenerationError } from "@/lib/generation/errors";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { isMissingNamedColumnError } from "@/lib/supabase/missing-schema";
import type { CourseRow } from "@/lib/supabase/types";

import { isCoverPathOf, type CoverMimeType, type CoverUpload } from "./cover";

/** Message shown while migration 20261208110000 is not applied (no column, no bucket). */
const COVERS_UNAVAILABLE =
  "Les images de couverture ne sont pas encore disponibles : la base de données doit être mise à jour.";

function storage() {
  return getSupabaseAdmin().storage.from(COVERS_BUCKET);
}

/** Deletes cover objects, logging failures: an orphan image is harmless. */
async function removeCoverObjects(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await storage().remove(paths);
  if (error) console.error("Cover removal failed:", error.message);
}

/**
 * Prepares the upload of a cover image: a signed upload URL for a new object
 * of the course folder. Nothing changes on the course until `registerCover`.
 *
 * @throws {GenerationError} When the bucket does not exist yet.
 */
export async function createCoverUpload(
  courseId: string,
  mimeType: CoverMimeType,
): Promise<CoverUpload> {
  const path = `${courseId}/${randomUUID()}.${COVER_MIME_TYPES[mimeType]}`;
  const { data, error } = await storage().createSignedUploadUrl(path);
  if (error) throw new GenerationError(COVERS_UNAVAILABLE, 503, error);
  return { path: data.path, token: data.token };
}

/**
 * Makes an uploaded image the cover of the course and deletes the previous
 * one. The path must be in the course folder and the stored object small
 * enough: the signed URL does not limit the size, so a heavy one is deleted.
 *
 * @throws {GenerationError} When the path or the file is refused, or before the migration.
 */
export async function registerCover(course: CourseRow, path: string): Promise<{ path: string }> {
  if (!isCoverPathOf(course.id, path)) throw new GenerationError("Image invalide.", 400);

  const { data: object, error: infoError } = await storage().info(path);
  if (infoError || !object) {
    throw new GenerationError("L'image n'a pas été reçue. La déposer à nouveau.", 404, infoError);
  }
  if ((object.size ?? 0) > MAX_COVER_SIZE_BYTES) {
    await removeCoverObjects([path]);
    throw new GenerationError("Image trop lourde (2 Mo au plus).", 400);
  }

  const { error } = await getSupabaseAdmin()
    .from("courses")
    .update({ cover_path: path })
    .eq("id", course.id);
  if (error) {
    await removeCoverObjects([path]);
    if (isMissingNamedColumnError(error, "cover_path")) {
      throw new GenerationError(COVERS_UNAVAILABLE, 503, error);
    }
    throw new Error(`Cover update failed: ${error.message}`);
  }
  invalidateCourse(course.id);
  if (course.cover_path && course.cover_path !== path) {
    await removeCoverObjects([course.cover_path]);
  }
  return { path };
}

/**
 * Removes the cover of the course: the cards go back to the subject
 * illustration.
 *
 * @throws If the update fails.
 */
export async function deleteCover(course: CourseRow): Promise<void> {
  if (!course.cover_path) return;
  const { error } = await getSupabaseAdmin()
    .from("courses")
    .update({ cover_path: null })
    .eq("id", course.id);
  if (error) throw new Error(`Cover removal failed: ${error.message}`);
  invalidateCourse(course.id);
  await removeCoverObjects([course.cover_path]);
}

/** Deletes the cover image of a course being deleted (its row is already gone). */
export async function removeCourseCoverFile(coverPath: string | null | undefined): Promise<void> {
  if (coverPath) await removeCoverObjects([coverPath]);
}
