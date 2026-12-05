/**
 * Business settings for courses and the questions a teacher edits. The limits
 * match the database checks where one exists; adjust them here, not in the
 * code that uses them.
 */

/** Longest course title, in characters (matches the `courses.title` check). */
export const MAX_COURSE_TITLE_LENGTH = 200;

/** Longest question prompt, in characters. */
export const MAX_PROMPT_LENGTH = 500;

/** Longest answer choice, in characters. */
export const MAX_CHOICE_LENGTH = 200;

/** Longest question explanation, in characters. */
export const MAX_EXPLANATION_LENGTH = 1000;

/** Times a course creation retries when a random share code is already taken. */
export const SHARE_CODE_MAX_ATTEMPTS = 5;
