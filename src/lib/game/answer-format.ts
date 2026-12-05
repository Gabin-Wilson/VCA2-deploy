import type { AnswerFormat } from "@/lib/config/answers";
import { MAX_WORD_LENGTH, MIN_WORD_LENGTH } from "@/lib/config/answers";

// The two patterns below are mirrored by the backfill of
// supabase/migrations/20261206120000_answer_formats.sql: change both together.
/**
 * A bare number: optional minus, digits, optional `,` or `.` decimal part of
 * 1, 2 or 4+ digits. Exactly 3 digits after the separator is refused: `1,000`
 * is more likely a thousands separator than a decimal, so it is not typeable.
 */
const NUMBER_PATTERN = /^-?\d+(?:[.,](?:\d{1,2}|\d{4,}))?$/;
/** Letters only, accents included: no space, hyphen, apostrophe or digit. */
const WORD_PATTERN = /^\p{L}+$/u;

/**
 * Normalizes text for comparison: case, accents and repeated spacing ignored.
 */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Normalizes a word for comparison: trimmed, accents removed, lowercase.
 */
export function normalizeWord(text: string): string {
  return normalizeText(text);
}

/**
 * Detects from its choices whether the right answer of a question can be
 * typed. The model never declares it. `number` when all choices (trimmed) are
 * bare numbers, `word` when all are a single word of
 * `MIN_WORD_LENGTH` to `MAX_WORD_LENGTH` letters, `phrase` otherwise.
 *
 * @param choices - The choices of the question.
 */
export function detectAnswerFormat(choices: readonly string[]): AnswerFormat {
  const trimmed = choices.map((choice) => choice.trim());
  if (trimmed.length === 0) return "phrase";
  if (trimmed.every((choice) => NUMBER_PATTERN.test(choice))) return "number";
  if (
    trimmed.every(
      (choice) =>
        WORD_PATTERN.test(choice) &&
        choice.length >= MIN_WORD_LENGTH &&
        choice.length <= MAX_WORD_LENGTH,
    )
  ) {
    return "word";
  }
  return "phrase";
}

/**
 * Reads a typed number: optional minus, digits, optional single `,` or `.`
 * decimal part (not of exactly 3 digits, see `NUMBER_PATTERN`), surrounding
 * spaces ignored.
 *
 * @returns The value, or `null` when the text is not such a number.
 */
export function parseNumberAnswer(text: string): number | null {
  const trimmed = text.trim();
  if (!NUMBER_PATTERN.test(trimmed)) return null;
  return Number(trimmed.replace(",", "."));
}

/**
 * Tells whether a typed answer matches the expected one.
 *
 * @param format - `number`: compared as numbers; `word`: compared without case or accents.
 * @param typed - What the student typed.
 * @param expected - The text of the right choice.
 */
export function matchesTypedAnswer(
  format: "number" | "word",
  typed: string,
  expected: string,
): boolean {
  if (format === "number") {
    const typedValue = parseNumberAnswer(typed);
    const expectedValue = parseNumberAnswer(expected);
    return typedValue !== null && expectedValue !== null && typedValue === expectedValue;
  }
  return normalizeWord(typed) === normalizeWord(expected);
}
