import { ANSWER_TIME_LIMIT_MS } from "@/lib/config/game";
import { computePoints } from "@/lib/game/points";
import type { Difficulty } from "@/lib/game/types";
import type { QuestionRow } from "@/lib/supabase/types";

/** Outcome of grading one answer. */
export interface Grade {
  correct: boolean;
  points: number;
  /** Elapsed time clamped to `[0, ANSWER_TIME_LIMIT_MS]`, the value stored in the database. */
  elapsedMs: number;
}

/**
 * Grades an answer against the stored question: correctness from
 * `correct_index`, points from `computePoints`. The elapsed time comes from
 * the browser, so it is clamped before use and storage.
 */
export function gradeAnswer(
  question: Pick<QuestionRow, "correct_index" | "difficulty">,
  choiceIndex: number,
  elapsedMs: number,
): Grade {
  const clamped = Math.min(Math.max(elapsedMs, 0), ANSWER_TIME_LIMIT_MS);
  const correct = choiceIndex === question.correct_index;
  return {
    correct,
    // The database check guarantees the difficulty range, so the cast only narrows the type.
    points: computePoints({
      correct,
      difficulty: question.difficulty as Difficulty,
      elapsedMs: clamped,
    }),
    elapsedMs: clamped,
  };
}
