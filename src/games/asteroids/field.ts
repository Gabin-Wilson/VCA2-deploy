import { MAX_TYPED_ANSWER_LENGTH } from "@/lib/config/answers";
import { parseNumberAnswer } from "@/lib/game/answer-format";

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

/**
 * Whether the text is a complete number the server accepts (same rule as
 * `parseNumberAnswer`), which enables the fire button.
 */
export function isSubmittableNumber(text: string): boolean {
  return text.trim().length <= MAX_TYPED_ANSWER_LENGTH && parseNumberAnswer(text) !== null;
}

/**
 * Flips the leading minus of the text, for keypads that have no minus key.
 * Text already at the length limit is returned unchanged when it has no minus,
 * so the toggle never drops its last digit.
 */
export function toggleSign(text: string): string {
  if (!text.startsWith("-") && text.length >= MAX_TYPED_ANSWER_LENGTH) return text;
  return sanitizeNumberInput(text.startsWith("-") ? text.slice(1) : `-${text}`);
}
