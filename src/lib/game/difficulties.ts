import { z } from "zod";

import { DIFFICULTY_BANDS, type DifficultyBand } from "@/lib/config/game";
import { DIFFICULTY_LEVELS, DIFFICULTY_MAX, DIFFICULTY_MIN } from "@/lib/config/generation";

import type { Difficulty } from "./types";

/**
 * Sorts a list of difficulty levels and drops repeats, so `[7, 0, 7]` and
 * `[0, 7]` mean the same choice.
 */
export function normalizeDifficulties(levels: readonly Difficulty[]): Difficulty[] {
  return DIFFICULTY_LEVELS.filter((level) => levels.includes(level));
}

/**
 * A non-empty choice of difficulty levels (0 to 10), as sent by the teacher
 * when generating or by the student before a run. Normalised by
 * {@link normalizeDifficulties}.
 */
export const difficultyListSchema = z
  .array(
    z
      .int()
      .refine((value): value is Difficulty =>
        (DIFFICULTY_LEVELS as readonly number[]).includes(value),
      ),
    { error: "Niveaux de difficulté invalides" },
  )
  .min(1, { error: "Choisis au moins un niveau de difficulté" })
  .max(DIFFICULTY_LEVELS.length * 2)
  .transform((levels) => normalizeDifficulties(levels as Difficulty[]));

/** Band (Facile, Moyen, Difficile) a level belongs to. */
export function difficultyBand(level: Difficulty): DifficultyBand {
  // The bands cover every level, so the fallback only satisfies the type checker.
  return (
    DIFFICULTY_BANDS.find((band) => level >= band.min && level <= band.max) ?? DIFFICULTY_BANDS[0]
  );
}

/** Every level from `min` to `max`, both included; empty when `min` is above `max`. */
export function levelsBetween(min: Difficulty, max: Difficulty): Difficulty[] {
  return DIFFICULTY_LEVELS.filter((level) => level >= min && level <= max);
}

/**
 * Lowest and highest level of a choice. An empty choice reads as the whole
 * scale, like a choice that was never made.
 */
export function levelRange(levels: readonly Difficulty[]): { min: Difficulty; max: Difficulty } {
  if (levels.length === 0) {
    return { min: DIFFICULTY_MIN, max: DIFFICULTY_MAX };
  }
  return { min: Math.min(...levels) as Difficulty, max: Math.max(...levels) as Difficulty };
}
