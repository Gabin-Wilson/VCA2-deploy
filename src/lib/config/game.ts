/**
 * Business settings for the mini-games: scoring, run length and timers.
 * Adjust them here, not in the code that uses them.
 */

import type { DIFFICULTY_LEVELS } from "./generation";

/** Identifiers of the available mini-games. */
export const GAME_IDS = ["quiz-chrono", "survival", "falling-answers"] as const;

/** Identifier of a mini-game. */
export type GameId = (typeof GAME_IDS)[number];

/**
 * Identifier of the review runs ("Réviser mes erreurs"): they replay the
 * questions the player last answered wrong, earn no points and stay off the
 * leaderboard. The `record_answer` SQL function repeats this value.
 */
export const REVIEW_GAME_ID = "review";

/** Identifier of anything that starts a run: a mini-game or a review. */
export type RunGameId = GameId | typeof REVIEW_GAME_ID;

/** Type guard for a mini-game identifier. */
export function isGameId(value: unknown): value is GameId {
  return typeof value === "string" && (GAME_IDS as readonly string[]).includes(value);
}

/** Difficulty of a question, one of `DIFFICULTY_LEVELS`. */
export type Difficulty = (typeof DIFFICULTY_LEVELS)[number];

/** Base points of a correct answer, by difficulty. */
export const POINTS_BY_DIFFICULTY: Record<Difficulty, number> = { 1: 100, 2: 200, 3: 300 };

/** Largest speed bonus, as a share of the base points (instant answer). */
export const SPEED_BONUS_MAX_RATIO = 0.5;

/** Time allowed to answer one question, in milliseconds. */
export const ANSWER_TIME_LIMIT_MS = 15000;

/** Questions in one run of the fixed-length games. */
export const QUESTIONS_PER_RUN = 10;

/** Lives at the start of a survival run. */
export const SURVIVAL_LIVES = 3;

/** Time an answer takes to fall in "falling answers", in milliseconds. */
export const FALLING_DURATION_MS = 8000;

/** Delay between the start of two consecutive falling answers, in milliseconds. */
export const FALLING_STAGGER_MS = 1500;
