/**
 * Business settings for question generation. They cap the cost of each
 * generation on the personal Claude API key; adjust them here, not in the code
 * that uses them.
 */

/** Largest accepted document, in bytes (10 MB). */
export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;

/** Most documents attached to one course. */
export const MAX_DOCUMENTS_PER_COURSE = 5;

/**
 * Most AI generations one course may run, failed ones included: each call
 * costs money on the personal Claude API key. Enforced by `claim_generation_slot`.
 */
export const MAX_GENERATIONS_PER_COURSE = 5;

/** Questions requested from the model when the teacher does not choose. */
export const DEFAULT_QUESTIONS_PER_GENERATION = 15;

/** Most questions one generation may request. */
export const MAX_QUESTIONS_PER_GENERATION = 100;

/**
 * Most existing question statements listed to the model so it does not write
 * them again. Each costs a few dozen input tokens; past this, the most recent
 * ones are kept.
 */
export const MAX_EXISTING_QUESTIONS_IN_PROMPT = 500;

/** Answer choices per question. */
export const CHOICES_PER_QUESTION = 4;

/** Easiest difficulty level. */
export const DIFFICULTY_MIN = 0 as const;

/** Hardest difficulty level. */
export const DIFFICULTY_MAX = 10 as const;

/**
 * Difficulty levels, from easiest to hardest. The `questions_difficulty_check`
 * constraint repeats the bounds (migration `20261208100000_difficulty_scale`).
 */
export const DIFFICULTY_LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

/** Level given to a question written by hand, and preselected in the form. */
export const DEFAULT_QUESTION_DIFFICULTY = 5;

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

/** Longest course topic a teacher may give (subject, theme, level), in characters. */
export const MAX_TOPIC_CHARS = 300;

/**
 * Longest text kept from one text, Word or PowerPoint document, in
 * characters. Longer text is truncated to cap the cost of a generation.
 */
export const MAX_EXTRACTED_TEXT_CHARS = 60_000;

/**
 * Limits given to officeparser when it reads a Word or PowerPoint file, to
 * stop zip bombs. Its defaults (512 MB, 2 million XML elements) are far above
 * what a 10 MB course document needs.
 */
export const OFFICE_DECOMPRESSION_LIMITS = {
  /** Total size of the unzipped files, in bytes (50 MB). */
  maxUncompressedBytes: 50 * 1024 * 1024,
  /** XML elements read from the document. */
  maxXmlElements: 200_000,
  /** Characters of raw markup kept on nodes (2 million). */
  maxRawContentLength: 2_000_000,
} as const;

/** Longest file name kept in a storage path, in characters (extension included). */
export const MAX_STORED_FILE_NAME_CHARS = 100;

/**
 * Longest run of the generation route, in seconds. Next.js only reads the
 * route's `maxDuration` export as a literal, so
 * `src/app/api/admin/generate/route.ts` repeats this value: change both.
 */
export const GENERATION_MAX_DURATION_S = 300;

/**
 * Time allowed to one Claude API call, in milliseconds. Kept below
 * `GENERATION_MAX_DURATION_S` so the route can still answer with a readable
 * error when the model is too slow.
 */
export const CLAUDE_TIMEOUT_MS = 280_000;

/** Automatic retries of a failed Claude API call. Each retry can take up to `CLAUDE_TIMEOUT_MS`. */
export const CLAUDE_MAX_RETRIES = 0;

/**
 * Output token ceiling of one generation, thinking included. Large enough for
 * `MAX_QUESTIONS_PER_GENERATION` questions; the call streams so a high value
 * does not hit HTTP timeouts.
 */
export const CLAUDE_MAX_TOKENS = 64_000;

/**
 * Reasoning effort of the model (`low` to `max`). `medium` is enough to write
 * questions from a course; raise it if the questions lack depth, at a higher
 * cost.
 */
export const CLAUDE_EFFORT = "medium" as const;

/**
 * Models that accept the server-side refusal fallback: when the model
 * declines a request, the API retries it on another model in the same call.
 * Other models run without it, since they reject the parameter.
 */
export const CLAUDE_REFUSAL_FALLBACK_MODELS: readonly string[] = [
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
  "claude-fable-5-2",
  "claude-fable-5-1",
];

/** Beta flag of the server-side refusal fallback. */
export const CLAUDE_REFUSAL_FALLBACK_BETA = "server-side-fallback-2026-07-01";

/** HTTP header carrying the teacher's admin token to the admin API routes. */
export const ADMIN_TOKEN_HEADER = "x-admin-token";

/**
 * HTTP header naming the course a signed-in owner manages, for the admin API
 * routes. The session cookie proves who is asking; the route checks ownership.
 */
export const ADMIN_COURSE_ID_HEADER = "x-course-id";
