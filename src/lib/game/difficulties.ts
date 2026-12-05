import { z } from "zod";

import { DIFFICULTY_LEVELS } from "@/lib/config/generation";

import type { Difficulty } from "./types";

/**
 * Sorts a list of difficulty levels and drops repeats, so `[3, 1, 3]` and
 * `[1, 3]` mean the same choice.
 */
export function normalizeDifficulties(levels: readonly Difficulty[]): Difficulty[] {
  return DIFFICULTY_LEVELS.filter((level) => levels.includes(level));
}

/**
 * A non-empty choice of difficulty levels (Facile, Moyen, Difficile), as sent
 * by the teacher when generating or by the student before a run. Normalised by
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
