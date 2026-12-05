import {
  ANSWER_TIME_LIMIT_MS,
  DEFAULT_GAME_SPEED,
  FALLING_DURATION_MS,
  FALLING_STAGGER_MS,
  GAME_SPEED_FACTORS,
  GAME_SPEEDS,
  type GameSpeed,
} from "@/lib/config/game";

/** Durations a mini-game runs with, derived from the course speed. */
export interface GameTiming {
  /** Time to answer one question, in milliseconds; `null` when nothing runs out. */
  answerTimeLimitMs: number | null;
  /** Time one answer takes to fall in "falling answers", in milliseconds. */
  fallingDurationMs: number;
  /** Delay between two falling answers, in milliseconds. */
  fallingStaggerMs: number;
}

/** Reads a stored speed; anything unknown (or a database not migrated yet) is the default. */
export function parseGameSpeed(value: unknown): GameSpeed {
  return typeof value === "string" && (GAME_SPEEDS as readonly string[]).includes(value)
    ? (value as GameSpeed)
    : DEFAULT_GAME_SPEED;
}

/**
 * Durations of the games for a course speed: the base durations of
 * `src/lib/config/game.ts` times the speed factor. Without a time limit the
 * answer time is `null` and falling answers move at the slow pace.
 */
export function gameTiming(speed: GameSpeed): GameTiming {
  const factor = GAME_SPEED_FACTORS[speed === "none" ? "slow" : speed];
  return {
    answerTimeLimitMs: speed === "none" ? null : Math.round(ANSWER_TIME_LIMIT_MS * factor),
    fallingDurationMs: Math.round(FALLING_DURATION_MS * factor),
    fallingStaggerMs: Math.round(FALLING_STAGGER_MS * factor),
  };
}
