import { ACCEPTED_DOCUMENT_TYPES, MAX_STORED_FILE_NAME_CHARS } from "@/lib/config/generation";
import { trimTrailingChars } from "@/lib/text";

/**
 * Document type helpers shared by the browser (upload form) and the server
 * (upload checks, model input). No secret, no I/O.
 */

/** One accepted document format, from `ACCEPTED_DOCUMENT_TYPES`. */
export type AcceptedDocumentType = (typeof ACCEPTED_DOCUMENT_TYPES)[number];

/** How a document reaches the model. */
export type DocumentKind = AcceptedDocumentType["kind"];

/** Value of the `accept` attribute of the upload input: every MIME type and extension. */
export const DOCUMENT_ACCEPT_ATTRIBUTE = ACCEPTED_DOCUMENT_TYPES.flatMap((type) => [
  type.mimeType,
  ...type.extensions,
]).join(",");

/** Accents left as separate marks by `normalize("NFD")`. */
const COMBINING_MARKS = /[\u0300-\u036f]/g;

/** Returns the lowercase extension of a file name, dot included, or `""`. */
function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(dot).toLowerCase() : "";
}

/**
 * Finds the accepted format of a file. The extension wins over the MIME type
 * because browsers report Markdown and Office files inconsistently (empty or
 * vendor-specific types); the MIME type is the fallback for names without a
 * known extension.
 *
 * @param fileName - Original file name.
 * @param mimeType - Type reported by the browser or the storage, possibly empty.
 * @returns The accepted format, or `null` when the file is not supported.
 */
export function resolveDocumentType(
  fileName: string,
  mimeType: string,
): AcceptedDocumentType | null {
  const extension = extensionOf(fileName);
  const byExtension = ACCEPTED_DOCUMENT_TYPES.find((type) =>
    (type.extensions as readonly string[]).includes(extension),
  );
  if (byExtension) return byExtension;
  const normalizedMime = mimeType.split(";")[0].trim().toLowerCase();
  return ACCEPTED_DOCUMENT_TYPES.find((type) => type.mimeType === normalizedMime) ?? null;
}

/**
 * Turns a file name into a safe storage key segment: accents removed, every
 * character outside `[A-Za-z0-9._-]` replaced by `-`, length capped by
 * `MAX_STORED_FILE_NAME_CHARS` while keeping the extension.
 *
 * @param fileName - Original file name, untrusted.
 * @returns A non-empty name safe to use in a storage path.
 */
export function toStorageSafeName(fileName: string): string {
  const rawExtension = extensionOf(fileName);
  // Only a short alphanumeric suffix counts as an extension ("../x" has none).
  const extension = /^\.[a-z0-9]{1,10}$/.test(rawExtension) ? rawExtension : "";
  const cleaned = fileName
    .slice(0, fileName.length - extension.length)
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    // Leading dots would make hidden or relative-looking names.
    .replace(/^[.-]+/, "");
  const base = trimTrailingChars(cleaned, ".-").slice(
    0,
    MAX_STORED_FILE_NAME_CHARS - extension.length,
  );
  return `${base || "document"}${extension}`;
}
