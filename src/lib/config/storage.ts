/** Storage settings, shared by the server and the browser. */

/**
 * Name of the private Supabase Storage bucket holding course documents. It
 * must match the bucket created in `supabase/migrations/`.
 */
export const DOCUMENTS_BUCKET = "documents";

/**
 * Name of the public Supabase Storage bucket holding course cover images. It
 * must match the bucket created in `supabase/migrations/20261208110000_course_covers.sql`.
 */
export const COVERS_BUCKET = "course-covers";

/** Largest cover image, in bytes (2 MB). The bucket enforces the same limit. */
export const MAX_COVER_SIZE_BYTES = 2 * 1024 * 1024;

/** Cover image formats, with their file extension. The bucket accepts the same types. */
export const COVER_MIME_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
} as const;

/** Admin API route that uploads, records and removes the cover image of a course. */
export const COVER_API_PATH = "/api/admin/cover";
