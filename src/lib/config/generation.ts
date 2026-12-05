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
