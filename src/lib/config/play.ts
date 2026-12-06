/**
 * Settings for the student-facing play API: nickname rules, token size
 * bound and the browser storage key. Adjust them here, not in the code that
 * uses them.
 */

/** Shortest accepted nickname, in characters (after trimming). */
export const NICKNAME_MIN_LENGTH = 1;

/** Longest accepted nickname, in characters. Must match the `players.nickname` check. */
export const NICKNAME_MAX_LENGTH = 24;

/** Longest player token the API accepts; rejects absurd input before hashing. */
export const PLAYER_TOKEN_MAX_LENGTH = 256;

/**
 * Prefix of the `localStorage` key under which the browser keeps a player's
 * credentials; the share code is appended (`vca2:player:<shareCode>`). The
 * `vca2` prefix (the project's working name, before Arcademy) stays: renaming
 * it would make every student lose their pseudo and their scores.
 */
export const PLAYER_STORAGE_KEY_PREFIX = "vca2:player:";

/**
 * Prefix of the `localStorage` key under which the browser keeps the difficulty
 * levels a student picked for a course (`vca2:levels-v2:<shareCode>`). The
 * version bump drops choices saved on the old 1 to 3 scale.
 */
export const LEVELS_STORAGE_KEY_PREFIX = "vca2:levels-v2:";

/**
 * How long the server keeps answering the slower way after finding that the
 * `submit_choice_answer` function is missing, before trying it again. Without
 * it, every answer would pay a failed round trip until the migration is applied.
 */
export const MISSING_FUNCTION_RETRY_MS = 60_000;
