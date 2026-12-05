/**
 * Business settings for the course lessons ("notions") and the course
 * overview. The limits stay below the database checks of
 * `supabase/migrations/20261206090000_course_lessons.sql`; adjust them here,
 * not in the code that uses them.
 */

/** Longest lesson title, in characters. */
export const MAX_LESSON_TITLE_LENGTH = 120;

/** Longest lesson summary, in characters. */
export const MAX_LESSON_SUMMARY_LENGTH = 2000;

/** Most key points in one lesson. */
export const MAX_LESSON_KEY_POINTS = 8;

/** Longest key point, in characters. */
export const MAX_LESSON_KEY_POINT_LENGTH = 300;

/** Longest lesson example, in characters. */
export const MAX_LESSON_EXAMPLE_LENGTH = 1500;

/** Longest "common pitfall" of a lesson, in characters. */
export const MAX_LESSON_PITFALL_LENGTH = 1000;

/** Longest course overview, in characters. */
export const MAX_COURSE_OVERVIEW_LENGTH = 3000;

/** Longest explanation of one answer choice, in characters. */
export const MAX_CHOICE_EXPLANATION_LENGTH = 500;

/**
 * Most new lessons one generation may add. Each lesson costs output tokens on
 * the personal Claude API key.
 */
export const MAX_LESSONS_PER_GENERATION = 10;

/** Most lessons one course may hold; a generation adds none beyond it. */
export const MAX_LESSONS_PER_COURSE = 40;
