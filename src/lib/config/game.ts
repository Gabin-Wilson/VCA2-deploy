/**
 * Business settings for the mini-games: scoring, run length and timers.
 * Adjust them here, not in the code that uses them.
 */

import { ANSWER_FORMATS, type AnswerFormat } from "./answers";
import type { DIFFICULTY_LEVELS } from "./generation";

/** Identifiers of the available mini-games. */
export const GAME_IDS = ["quiz-chrono", "survival", "falling-answers", "asteroids"] as const;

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

/** Fewest compatible questions a choice game needs to be offered. */
export const MIN_QUESTIONS_PER_GAME = 1;

/** Fewest compatible questions a typed game needs to be offered: one question alone makes a poor run. */
export const MIN_QUESTIONS_TYPED_GAME = 3;

/** Time an asteroid takes to reach the base in "asteroids", in milliseconds. */
export const ASTEROID_FALL_DURATION_MS = ANSWER_TIME_LIMIT_MS;

/** Interval between two refreshes of the asteroid position, in milliseconds. */
export const ASTEROID_TICK_MS = 50;

/** How the student answers in a mini-game: picks a choice or types the answer. */
export type GameInput = "choice" | "typed";

/**
 * What a mini-game needs from a course. It lives here, not in the game
 * modules, because availability is also decided server side and those modules
 * pull in client components.
 */
export interface GameMeta {
  /** Answer formats of the questions the game can play. */
  answerFormats: readonly AnswerFormat[];
  /** Fewest compatible questions for the game to be offered. */
  minQuestions: number;
  /** Whether the student picks among the choices or types the answer. */
  input: GameInput;
}

/** Requirements of each mini-game; the single source for `GameDefinition`. */
export const GAME_META: Record<GameId, GameMeta> = {
  "quiz-chrono": {
    answerFormats: ANSWER_FORMATS,
    minQuestions: MIN_QUESTIONS_PER_GAME,
    input: "choice",
  },
  survival: {
    answerFormats: ANSWER_FORMATS,
    minQuestions: MIN_QUESTIONS_PER_GAME,
    input: "choice",
  },
  "falling-answers": {
    answerFormats: ANSWER_FORMATS,
    minQuestions: MIN_QUESTIONS_PER_GAME,
    input: "choice",
  },
  asteroids: {
    answerFormats: ["number"],
    minQuestions: MIN_QUESTIONS_TYPED_GAME,
    input: "typed",
  },
};
