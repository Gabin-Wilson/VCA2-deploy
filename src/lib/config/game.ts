/**
 * Business settings for the mini-games: scoring, run length and timers.
 * Adjust them here, not in the code that uses them.
 */

import { ANSWER_FORMATS, type AnswerFormat } from "./answers";
import { DIFFICULTY_LEVELS } from "./generation";

/** Identifiers of the available mini-games. */
export const GAME_IDS = ["quiz-chrono", "asteroids", "arrow-words"] as const;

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

/** Colour family of a difficulty band, drawn from the badge tones. */
export type DifficultyTone = "success" | "warning" | "danger";

/** A named range of difficulty levels, shown with its own colour. */
export interface DifficultyBand {
  key: "easy" | "medium" | "hard";
  label: string;
  /** Lowest level of the band, included. */
  min: Difficulty;
  /** Highest level of the band, included. */
  max: Difficulty;
  tone: DifficultyTone;
}

/** Bands that cover every level once, from easiest to hardest. */
export const DIFFICULTY_BANDS: readonly DifficultyBand[] = [
  { key: "easy", label: "Facile", min: 0, max: 3, tone: "success" },
  { key: "medium", label: "Moyen", min: 4, max: 6, tone: "warning" },
  { key: "hard", label: "Difficile", min: 7, max: 10, tone: "danger" },
];

/** Base points of a correct answer at level 0. */
export const POINTS_BASE = 100;

/** Base points added by each difficulty level: level 10 is worth 300. */
export const POINTS_PER_LEVEL = 20;

/** Base points of a correct answer, by difficulty. */
export const POINTS_BY_DIFFICULTY: Record<Difficulty, number> = Object.fromEntries(
  DIFFICULTY_LEVELS.map((level) => [level, POINTS_BASE + POINTS_PER_LEVEL * level]),
) as Record<Difficulty, number>;

/** Largest speed bonus, as a share of the base points (instant answer). */
export const SPEED_BONUS_MAX_RATIO = 0.5;

/** Time allowed to answer one question, in milliseconds. */
export const ANSWER_TIME_LIMIT_MS = 15000;

/** Questions in one run of the fixed-length games. */
export const QUESTIONS_PER_RUN = 10;

/** Fewest compatible questions a choice game needs to be offered. */
export const MIN_QUESTIONS_PER_GAME = 1;

/** Fewest compatible questions a typed game needs to be offered: one question alone makes a poor run. */
export const MIN_QUESTIONS_TYPED_GAME = 3;

/** Time an asteroid takes to reach the base in "asteroids", in milliseconds. */
export const ASTEROID_FALL_DURATION_MS = ANSWER_TIME_LIMIT_MS;

/**
 * Games where a typed answer can be tried again until it is right (ADR 0020):
 * a wrong try is not recorded and reveals nothing, a right one is recorded.
 */
export const RETRY_GAME_IDS: readonly GameId[] = ["asteroids", "arrow-words"];

/** Fewest one-word questions "Mots fléchés" needs: fewer make a grid with almost no crossing. */
export const MIN_QUESTIONS_ARROW_WORDS = 4;

/** Most words in a "Mots fléchés" grid. */
export const ARROW_WORDS_MAX_WORDS = 8;

/** Most rows or columns of a "Mots fléchés" grid, so it fits a phone screen. */
export const ARROW_WORDS_MAX_SIZE = 12;

/** Interval between two refreshes of the asteroid position, in milliseconds. */
export const ASTEROID_TICK_MS = 50;

/**
 * Pause in typing after which "Astéroïdes" tries the number by itself, in
 * milliseconds: long enough not to send "1" while the student types "12".
 */
export const ASTEROID_CHECK_DELAY_MS = 450;

/** Time a hit or landed asteroid stays on screen for its explosion, in milliseconds. */
export const ASTEROID_EXPLOSION_MS = 700;

/** Most asteroids falling at the same time in "Astéroïdes". */
export const ASTEROID_MAX_ON_SCREEN = 3;

/**
 * Time between two asteroids entering the field, as a share of the fall time:
 * at 0.4, a new one comes in while the previous is not yet halfway down.
 */
export const ASTEROID_SPAWN_SHARE = 0.4;

/**
 * Speed of the timed games, set by the teacher for the whole course: the same
 * for every student, so the leaderboard stays fair. The `game_speed` column of
 * `courses` repeats these values.
 */
export const GAME_SPEEDS = ["fast", "normal", "slow", "none"] as const;

/** One of the `GAME_SPEEDS`. */
export type GameSpeed = (typeof GAME_SPEEDS)[number];

/** Speed of a course whose teacher did not choose. */
export const DEFAULT_GAME_SPEED: GameSpeed = "normal";

/** Teacher-facing label of each speed. */
export const GAME_SPEED_LABELS: Record<GameSpeed, string> = {
  fast: "Rapide",
  normal: "Moyen",
  slow: "Lent",
  none: "Sans temps",
};

/**
 * Multiplier of every game duration (answer time, falls) per timed speed. With
 * "none" nothing runs out: falling games then move at the "slow" pace.
 */
export const GAME_SPEED_FACTORS: Record<Exclude<GameSpeed, "none">, number> = {
  fast: 0.6,
  normal: 1,
  slow: 1.6,
};

/** Share of the play area an asteroid descends before hovering, when the course has no time limit. */
export const ASTEROID_UNTIMED_STOP = 0.5;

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

/** Requirements shared by the games where the student picks among the choices. */
const CHOICE_GAME_META: GameMeta = {
  answerFormats: ANSWER_FORMATS,
  minQuestions: MIN_QUESTIONS_PER_GAME,
  input: "choice",
};

/** Requirements of each mini-game; the single source for `GameDefinition`. */
export const GAME_META: Record<GameId, GameMeta> = {
  "quiz-chrono": CHOICE_GAME_META,
  asteroids: {
    answerFormats: ["number"],
    minQuestions: MIN_QUESTIONS_TYPED_GAME,
    input: "typed",
  },
  "arrow-words": {
    answerFormats: ["word"],
    minQuestions: MIN_QUESTIONS_ARROW_WORDS,
    input: "typed",
  },
};
