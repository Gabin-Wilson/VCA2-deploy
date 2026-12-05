import { MAX_TYPED_ANSWER_LENGTH } from "@/lib/config/answers";

/** Matches a number the server accepts: optional minus, digits, optional decimal part. */
const SUBMITTABLE_NUMBER = /^-?\d+(?:[.,]\d+)?$/;

/**
 * Share of the fall already done, from 0 (top) to 1 (base reached). Clamped,
 * so a late timer tick or a negative elapsed time never leaves the play area.
 */
export function asteroidProgress(elapsedMs: number, fallDurationMs: number): number {
  if (fallDurationMs <= 0) return 1;
  return Math.min(1, Math.max(0, elapsedMs / fallDurationMs));
}

/**
 * Cleans what the student types in the answer field: keeps digits, at most
 * one leading minus and the first decimal separator (comma or dot), and cuts
 * the text to `MAX_TYPED_ANSWER_LENGTH`.
 */
export function sanitizeNumberInput(raw: string): string {
  let out = "";
  let hasSeparator = false;
  for (const char of raw) {
    if (/\d/.test(char)) out += char;
    else if (char === "-" && out === "") out = "-";
    else if ((char === "," || char === ".") && !hasSeparator && /\d$/.test(out)) {
      out += char;
      hasSeparator = true;
    }
  }
  return out.slice(0, MAX_TYPED_ANSWER_LENGTH);
}

/** Whether the text is a complete number that can be sent (enables the fire button). */
export function isSubmittableNumber(text: string): boolean {
  const value = text.trim();
  return value.length <= MAX_TYPED_ANSWER_LENGTH && SUBMITTABLE_NUMBER.test(value);
}
