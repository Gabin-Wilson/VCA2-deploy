import { z } from "zod";

import { COVER_MIME_TYPES, COVERS_BUCKET, MAX_COVER_SIZE_BYTES } from "@/lib/config/storage";
import { trimTrailingChars } from "@/lib/text";

/** An accepted cover image MIME type. */
export type CoverMimeType = keyof typeof COVER_MIME_TYPES;

const COVER_TYPES = Object.keys(COVER_MIME_TYPES) as [CoverMimeType, ...CoverMimeType[]];

/** Object name of a cover inside its course folder: a UUID and an accepted extension. */
const COVER_NAME_PATTERN = new RegExp(
  `^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.(${Object.values(COVER_MIME_TYPES).join("|")})$`,
);

/** Body of `POST` on the cover route: what the browser is about to upload. */
export const coverUploadRequestSchema = z.object({
  mimeType: z.enum(COVER_TYPES, "Format d'image non accepté (PNG, JPEG ou WebP)."),
  size: z.int().positive().max(MAX_COVER_SIZE_BYTES, "Image trop lourde (2 Mo au plus)."),
});

/** Body of `PUT` on the cover route: the uploaded object to record. */
export const coverRegisterRequestSchema = z.object({
  path: z.string().min(1).max(256),
});

/** Body of `DELETE` on the cover route (the course comes from the credentials). */
export const coverDeleteRequestSchema = z.object({});

/** Answer of `POST` on the cover route: where and how to upload the image. */
export interface CoverUpload {
  path: string;
  token: string;
}

/**
 * Whether `path` is a cover object of this course (`<course id>/<uuid>.<ext>`),
 * so a teacher can only point their course at an image of their own folder.
 */
export function isCoverPathOf(courseId: string, path: string): boolean {
  const prefix = `${courseId}/`;
  return path.startsWith(prefix) && COVER_NAME_PATTERN.test(path.slice(prefix.length));
}

/**
 * Public URL of a cover image, or `null` when the course has none. The bucket
 * is public, so the URL works for every visitor without signing.
 *
 * @param supabaseUrl - Base URL of the Supabase project (`NEXT_PUBLIC_SUPABASE_URL`).
 */
export function coverPublicUrl(
  supabaseUrl: string,
  path: string | null | undefined,
): string | null {
  if (!path) return null;
  const base = trimTrailingChars(supabaseUrl, "/");
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/${COVERS_BUCKET}/${encoded}`;
}
