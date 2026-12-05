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

/**
 * Most digits a typeable number may have after the decimal comma. A decimal
 * part of exactly 3 digits is refused by the detection because it looks like
 * a thousands separator, so generation asks for at most this many.
 */
export const MAX_TYPED_DECIMALS = 2;

/** Most characters a typed answer may have; longer text is rejected by the API. */
export const MAX_TYPED_ANSWER_LENGTH = 40;

/**
 * Answer mix a teacher can steer generation toward: `mixed` leaves the model
 * free, `number` and `word` ask for mostly typeable answers of that format.
 */
export const ANSWER_FORMAT_TARGETS = ["mixed", "number", "word"] as const;

/** One of the `ANSWER_FORMAT_TARGETS`. */
export type AnswerFormatTarget = (typeof ANSWER_FORMAT_TARGETS)[number];

/** Target used when the teacher does not choose. */
export const DEFAULT_ANSWER_FORMAT_TARGET: AnswerFormatTarget = "mixed";

/** French label of each target, as shown in the teacher panel. */
export const ANSWER_FORMAT_TARGET_LABELS: Record<AnswerFormatTarget, string> = {
  mixed: "Mixte",
  number: "Surtout des réponses numériques",
  word: "Surtout des réponses en un mot",
};

/**
 * Label of each answer format on a question of the teacher list. `null`
 * means no badge: a phrase is the common case, so only the typeable formats
 * are flagged.
 */
export const ANSWER_FORMAT_BADGE_LABELS: Record<AnswerFormat, string | null> = {
  number: "Nombre",
  word: "Mot",
  phrase: null,
};
