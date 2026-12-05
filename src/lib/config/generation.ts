/**
 * Business settings for question generation. They cap the cost of each
 * generation on the personal OpenAI key; adjust them here, not in the code
 * that uses them.
 */

/** Largest accepted document, in bytes (10 MB). */
export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;

/** Most documents attached to one course. */
export const MAX_DOCUMENTS_PER_COURSE = 5;

/** Questions requested from the model when the teacher does not choose. */
export const DEFAULT_QUESTIONS_PER_GENERATION = 15;

/** Most questions one generation may request. */
export const MAX_QUESTIONS_PER_GENERATION = 30;

/** Answer choices per question. */
export const CHOICES_PER_QUESTION = 4;

/** Difficulty levels, from easiest to hardest. */
export const DIFFICULTY_LEVELS = [1, 2, 3] as const;

/**
 * Document formats a teacher may upload, with their canonical MIME type and
 * accepted file extensions. `kind` decides how the file reaches the model:
 * PDF and images are sent as is, Word and PowerPoint are converted to text,
 * plain text and Markdown are read as UTF-8.
 */
export const ACCEPTED_DOCUMENT_TYPES = [
  { kind: "pdf", mimeType: "application/pdf", extensions: [".pdf"] },
  { kind: "text", mimeType: "text/plain", extensions: [".txt"] },
  { kind: "text", mimeType: "text/markdown", extensions: [".md", ".markdown"] },
  {
    kind: "docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    extensions: [".docx"],
  },
  {
    kind: "pptx",
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    extensions: [".pptx"],
  },
  { kind: "image", mimeType: "image/png", extensions: [".png"] },
  { kind: "image", mimeType: "image/jpeg", extensions: [".jpg", ".jpeg"] },
  { kind: "image", mimeType: "image/webp", extensions: [".webp"] },
  { kind: "image", mimeType: "image/gif", extensions: [".gif"] },
] as const;

/** Longest text a teacher may paste instead of (or besides) documents, in characters. */
export const MAX_PASTED_TEXT_CHARS = 50_000;

/**
 * Longest text kept from one text, Word or PowerPoint document, in
 * characters. Longer text is truncated to cap the cost of a generation.
 */
export const MAX_EXTRACTED_TEXT_CHARS = 60_000;

/** Longest file name kept in a storage path, in characters (extension included). */
export const MAX_STORED_FILE_NAME_CHARS = 100;

/**
 * Longest run of the generation route, in seconds. Next.js only reads the
 * route's `maxDuration` export as a literal, so
 * `src/app/api/admin/generate/route.ts` repeats this value: change both.
 */
export const GENERATION_MAX_DURATION_S = 300;

/**
 * Time allowed to one OpenAI call, in milliseconds. Kept below
 * `GENERATION_MAX_DURATION_S` so the route can still answer with a readable
 * error when the model is too slow.
 */
export const OPENAI_TIMEOUT_MS = 240_000;

/** Automatic retries of a failed OpenAI call. Each retry can take up to `OPENAI_TIMEOUT_MS`. */
export const OPENAI_MAX_RETRIES = 0;

/** Detail level of the images sent to the model: `low` is cheaper, `high` reads small text better. */
export const IMAGE_INPUT_DETAIL = "auto" as const;

/** HTTP header carrying the teacher's admin token to the admin API routes. */
export const ADMIN_TOKEN_HEADER = "x-admin-token";
