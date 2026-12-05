/**
 * Formats of the right answer of a question. Every question stays a
 * four-choice MCQ; the format says whether the right answer can also be typed:
 * `number` (all choices are bare numbers), `word` (all choices are one word)
 * or `phrase` (anything else: choices only).
 */
export const ANSWER_FORMATS = ["number", "word", "phrase"] as const;

/** One of the `ANSWER_FORMATS`. */
export type AnswerFormat = (typeof ANSWER_FORMATS)[number];

/** Shortest choice, in letters, that still counts as a typeable word. */
export const MIN_WORD_LENGTH = 2;

/** Longest choice, in letters, that still counts as a typeable word. */
export const MAX_WORD_LENGTH = 15;
