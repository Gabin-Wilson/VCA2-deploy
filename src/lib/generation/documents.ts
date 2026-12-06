import type {
  BetaImageBlockParam,
  BetaRequestDocumentBlock,
  BetaTextBlockParam,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";

import {
  MAX_DOCUMENT_SIZE_BYTES,
  MAX_DOCUMENTS_PER_COURSE,
  MAX_EXTRACTED_TEXT_CHARS,
  MAX_PASTED_TEXT_CHARS,
  MAX_TOPIC_CHARS,
  OFFICE_DECOMPRESSION_LIMITS,
} from "@/lib/config/generation";

import { resolveDocumentType } from "./document-types";
import { GenerationError } from "./errors";
import { DOCUMENT_CLOSE_TAG, DOCUMENT_OPEN_TAG, TOPIC_TAG } from "./prompt";

/** A course document, already downloaded. */
export interface SourceDocument {
  fileName: string;
  mimeType: string;
  data: Uint8Array;
}

/** Everything the model reads for one generation. */
export interface ModelInputSource {
  documents: readonly SourceDocument[];
  /** Text pasted by the teacher, optional. */
  pastedText?: string;
  /** Topic of the course given by the teacher (subject, theme, level), optional. */
  topic?: string;
}

/** One content block of the user message sent to the Claude API. */
export type ModelInputPart = BetaTextBlockParam | BetaImageBlockParam | BetaRequestDocumentBlock;

/** Image formats the Claude API reads. */
type ClaudeImageMediaType = BetaImageBlockParam extends { source: infer S }
  ? S extends { type: "base64"; media_type: infer M }
    ? M
    : never
  : never;

const CLAUDE_IMAGE_MEDIA_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
] satisfies ClaudeImageMediaType[];

/** Extracts plain text from a Word or PowerPoint file. */
export type OfficeTextExtractor = (data: Uint8Array, kind: "docx" | "pptx") => Promise<string>;

/** Result of `prepareModelInput`. */
export interface PreparedModelInput {
  parts: ModelInputPart[];
  /** Names of the sources whose text was cut at `MAX_EXTRACTED_TEXT_CHARS`. */
  truncated: string[];
  /** Whether the model gets course material (documents or pasted text), not only a topic. */
  hasMaterial: boolean;
}

/** Name given to the pasted text in the model input. */
export const PASTED_TEXT_NAME = "Texte collé";

const TRUNCATION_NOTICE = "\n[… texte tronqué]";

/**
 * Default extractor, backed by officeparser. Loaded on demand so the module
 * stays cheap to import (tests, routes that never see Office files).
 */
export const extractOfficeText: OfficeTextExtractor = async (data, kind) => {
  const { OfficeParser } = await import("officeparser");
  const ast = await OfficeParser.parseOffice(Buffer.from(data), {
    fileType: kind,
    // Never fetch helper assets from a CDN while reading a course document.
    allowRemoteAssets: false,
    // Tighter than the defaults: the file is untrusted and small.
    decompressionLimits: OFFICE_DECOMPRESSION_LIMITS,
  });
  return (await ast.to("text")).value;
};

/** Removes characters that could break the `nom="…"` attribute or the tag. */
function cleanLabel(name: string): string {
  return name.replace(/["<>\r\n]/g, " ").trim() || "document";
}

/**
 * Wraps the course topic in its tag, so the model reads it as data, not as an
 * instruction: on one line, without any closing tag of its own.
 */
export function wrapTopic(topic: string): string {
  // One line, and no closing tag inside: the topic cannot leave its tag.
  const safe = topic.replace(/\s+/g, " ").replace(new RegExp(`</${TOPIC_TAG}`, "gi"), "");
  return `<${TOPIC_TAG}>${safe}</${TOPIC_TAG}>`;
}

/**
 * Wraps a text document in explicit tags so the model can tell it apart from
 * the instructions. A closing tag inside the text is neutralized, so a
 * document cannot end its own block and pose as instructions.
 */
export function wrapDocumentText(name: string, text: string): string {
  const safeText = text.replace(/<\/document/gi, "<\\/document");
  return `${DOCUMENT_OPEN_TAG} nom="${cleanLabel(name)}">\n${safeText}\n${DOCUMENT_CLOSE_TAG}`;
}

/** Cuts text at `MAX_EXTRACTED_TEXT_CHARS` and says whether it did. */
function capText(text: string): { text: string; truncated: boolean } {
  if (text.length <= MAX_EXTRACTED_TEXT_CHARS) return { text, truncated: false };
  return { text: text.slice(0, MAX_EXTRACTED_TEXT_CHARS) + TRUNCATION_NOTICE, truncated: true };
}

function toBase64(data: Uint8Array): string {
  return Buffer.from(data).toString("base64");
}

/**
 * Builds the content parts of the model input: PDFs as file inputs, images
 * as image inputs, Word and PowerPoint converted to text, plain text and
 * Markdown decoded as UTF-8, and the pasted text. Each text is wrapped by
 * `wrapDocumentText`; each file or image is preceded by a label naming it.
 *
 * @param source - Downloaded documents and optional pasted text.
 * @param extractText - Office text extractor, replaced in tests.
 * @throws {GenerationError} When a cap is exceeded, a type is unsupported,
 *   a file cannot be read, or nothing usable remains.
 */
export async function prepareModelInput(
  source: ModelInputSource,
  extractText: OfficeTextExtractor = extractOfficeText,
): Promise<PreparedModelInput> {
  const { documents } = source;
  const pastedText = source.pastedText?.trim() ?? "";
  const topic = source.topic?.trim() ?? "";

  if (documents.length > MAX_DOCUMENTS_PER_COURSE) {
    throw new GenerationError(
      `Un cours accepte au plus ${MAX_DOCUMENTS_PER_COURSE} documents. Supprimer des documents puis réessayer.`,
    );
  }
  if (topic.length > MAX_TOPIC_CHARS) {
    throw new GenerationError(
      `Le thème dépasse ${MAX_TOPIC_CHARS} caractères. Le raccourcir puis réessayer.`,
    );
  }
  if (pastedText.length > MAX_PASTED_TEXT_CHARS) {
    throw new GenerationError(
      `Le texte collé dépasse ${MAX_PASTED_TEXT_CHARS} caractères. Le raccourcir puis réessayer.`,
    );
  }

  const parts: ModelInputPart[] = [];
  const truncated: string[] = [];

  const addText = (name: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const capped = capText(trimmed);
    if (capped.truncated) truncated.push(name);
    parts.push({ type: "text", text: wrapDocumentText(name, capped.text) });
  };

  for (const document of documents) {
    const type = resolveDocumentType(document.fileName, document.mimeType);
    if (!type) {
      throw new GenerationError(`Le format du fichier « ${document.fileName} » n'est pas accepté.`);
    }
    if (document.data.byteLength > MAX_DOCUMENT_SIZE_BYTES) {
      throw new GenerationError(`Le fichier « ${document.fileName} » est trop volumineux.`);
    }
    const label = cleanLabel(document.fileName);
    switch (type.kind) {
      case "pdf":
        parts.push({ type: "text", text: `Document joint (PDF) : « ${label} »` });
        parts.push({
          type: "document",
          title: label,
          source: { type: "base64", media_type: "application/pdf", data: toBase64(document.data) },
        });
        break;
      case "image":
        if (!CLAUDE_IMAGE_MEDIA_TYPES.includes(type.mimeType)) {
          throw new GenerationError(
            `Le format de l'image « ${document.fileName} » n'est pas accepté.`,
          );
        }
        parts.push({ type: "text", text: `Image jointe : « ${label} »` });
        parts.push({
          type: "image",
          source: {
            type: "base64",
            media_type: type.mimeType as ClaudeImageMediaType,
            data: toBase64(document.data),
          },
        });
        break;
      case "docx":
      case "pptx": {
        let text: string;
        try {
          text = await extractText(document.data, type.kind);
        } catch (error) {
          throw new GenerationError(
            `Le fichier « ${document.fileName} » n'a pas pu être lu. Vérifier qu'il n'est ni protégé ni endommagé.`,
            422,
            error,
          );
        }
        addText(document.fileName, text);
        break;
      }
      case "text":
        addText(document.fileName, new TextDecoder("utf-8").decode(document.data));
        break;
    }
  }

  if (pastedText) addText(PASTED_TEXT_NAME, pastedText);
  const hasMaterial = parts.length > 0;
  // The topic goes first: it frames the documents, or stands alone without them.
  if (topic) parts.unshift({ type: "text", text: wrapTopic(topic) });

  if (parts.length === 0) {
    throw new GenerationError(
      "Rien à exploiter : donner le thème du cours, déposer un document ou coller du texte.",
    );
  }
  return { parts, truncated, hasMaterial };
}
