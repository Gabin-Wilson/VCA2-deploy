import { z } from "zod";

import { ANSWER_FORMAT_TARGETS, DEFAULT_ANSWER_FORMAT_TARGET } from "@/lib/config/answers";
import { difficultyListSchema } from "@/lib/game/difficulties";
import {
  MAX_PASTED_TEXT_CHARS,
  MAX_QUESTIONS_PER_GENERATION,
  MAX_TOPIC_CHARS,
} from "@/lib/config/generation";

/**
 * Contract of the admin document and generation routes, shared by the route
 * handlers and the teacher panel. Browser-safe: schemas and types only.
 */

/** Path of the document route (`POST` create upload, `PUT` register, `DELETE`). */
export const DOCUMENTS_API_PATH = "/api/admin/documents";

/** Path of the generation route. */
export const GENERATE_API_PATH = "/api/admin/generate";

const fileNameSchema = z.string().trim().min(1).max(255);

/** Body of `POST /api/admin/documents`: ask for a signed upload URL. */
export const createUploadRequestSchema = z.object({
  fileName: fileNameSchema,
  mimeType: z.string().max(255),
  size: z.int().positive(),
});

/** Body of `PUT /api/admin/documents`: record a document once uploaded. */
export const registerDocumentRequestSchema = createUploadRequestSchema.extend({
  path: z.string().min(1).max(1024),
});

/** Body of `DELETE /api/admin/documents`. */
export const deleteDocumentRequestSchema = z.object({
  documentId: z.uuid(),
});

/** Body of `POST /api/admin/generate`. */
export const generateRequestSchema = z.object({
  count: z.int().min(1).max(MAX_QUESTIONS_PER_GENERATION),
  pastedText: z.string().max(MAX_PASTED_TEXT_CHARS).optional(),
  /** Topic of the course (subject, theme, level): enough on its own, without documents (ADR 0017). */
  topic: z.string().trim().max(MAX_TOPIC_CHARS).optional(),
  answerFormatTarget: z.enum(ANSWER_FORMAT_TARGETS).default(DEFAULT_ANSWER_FORMAT_TARGET),
  /** Difficulty levels to generate; all of them when omitted. */
  difficulties: difficultyListSchema.optional(),
});

/** A document as listed in the teacher panel. */
export interface DocumentSummary {
  id: string;
  fileName: string;
  sizeBytes: number;
}

/** Response of `POST /api/admin/documents`. */
export interface DocumentUpload {
  /** Storage path, to pass back when registering the document. */
  path: string;
  /** Token for `uploadToSignedUrl`. */
  token: string;
  signedUrl: string;
  /** Canonical MIME type to upload with. */
  mimeType: string;
}

/** Response of `POST /api/admin/generate`. */
export interface GenerationResult {
  /** Questions stored. */
  inserted: number;
  /** Items dropped by validation. */
  rejected: number;
  /** Sources whose text was truncated before reaching the model. */
  truncated: string[];
  /** New lessons ("notions") stored. */
  lessonsInserted: number;
  /** Whether the course overview was written by this generation. */
  overviewSaved: boolean;
}

/** Error body returned by every admin route. */
export interface ApiErrorBody {
  error: string;
}
