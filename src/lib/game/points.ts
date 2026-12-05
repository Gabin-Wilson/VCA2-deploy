import {
  ANSWER_TIME_LIMIT_MS,
  POINTS_BY_DIFFICULTY,
  SPEED_BONUS_MAX_RATIO,
} from "@/lib/config/game";

import type { Difficulty } from "./types";

/**
 * Computes the points earned by an answer: zero when wrong, otherwise the
 * base points of the difficulty plus a bonus that shrinks linearly with the
 * time taken. Runs on the server only.
 */
export function computePoints(input: {
  correct: boolean;
  difficulty: Difficulty;
  elapsedMs: number;
}): number {
  if (!input.correct) return 0;
  const base = POINTS_BY_DIFFICULTY[input.difficulty];
  const elapsed = Math.min(Math.max(input.elapsedMs, 0), ANSWER_TIME_LIMIT_MS);
  const remainingRatio = 1 - elapsed / ANSWER_TIME_LIMIT_MS;
  return base + Math.round(base * SPEED_BONUS_MAX_RATIO * remainingRatio);
}
