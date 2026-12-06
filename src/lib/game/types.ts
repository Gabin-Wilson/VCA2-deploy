import { z } from "zod";

import { CHOICES_PER_QUESTION } from "@/lib/config/generation";

export type { Difficulty } from "@/lib/config/game";
import { type AnswerFormat, MAX_TYPED_ANSWER_LENGTH } from "@/lib/config/answers";
import type { Difficulty } from "@/lib/config/game";
import type { Lesson } from "@/lib/lessons/types";

/** A question as stored on the server, with its answer. Never sent as is to the browser. */
export interface Question {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  difficulty: Difficulty;
  /** Whether the right answer can also be typed, detected from the choices. */
  answerFormat: AnswerFormat;
  /** Lesson ("notion") the question checks; `null` when it has none. */
  lessonId: string | null;
  /** Why each choice is right or wrong, in the order of `choices`; empty when unknown. */
  choiceExplanations: string[];
}

/** A question as shown to the student: no answer, no explanation, no lesson. */
export type PublicQuestion = Omit<
  Question,
  "correctIndex" | "explanation" | "lessonId" | "choiceExplanations"
>;

/** An answer sent by the student: a picked choice or a typed text. */
export type AnswerSubmission =
  | { questionId: string; elapsedMs: number; choiceIndex: number }
  | { questionId: string; elapsedMs: number; typed: string }
  // The time ran out: always wrong, 0 points, and the verdict reveals the answer (ADR 0013).
  | { questionId: string; elapsedMs: number; timedOut: true };

/** A typed answer tried in a game that allows retries: recorded only when right (ADR 0020). */
export type TypedAttempt = { questionId: string; elapsedMs: number; typed: string };

/** The server's verdict on an answer, revealed after submission. */
export interface AnswerResult {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  /** Why the chosen choice is right or wrong; empty when unknown. */
  choiceExplanation: string;
  /**
   * Lesson of the question, to review after a mistake; `null` when the
   * question has none. Sent only with the verdict, like the correct answer.
   */
  lesson: Lesson | null;
  /** Points earned by this answer. */
  points: number;
  /** Points accumulated so far in the current run. */
  runPoints: number;
}

const submissionBase = {
  questionId: z.string().min(1),
  elapsedMs: z.number().int().min(0),
};

/** Validates an answer by choice. Strict: an extra `typed` field is refused. */
export const choiceSubmissionSchema = z.strictObject({
  ...submissionBase,
  choiceIndex: z
    .number()
    .int()
    .min(0)
    .max(CHOICES_PER_QUESTION - 1),
});

/** Validates a typed answer: trimmed, 1 to `MAX_TYPED_ANSWER_LENGTH` characters. */
export const typedSubmissionSchema = z.strictObject({
  ...submissionBase,
  typed: z.string().trim().min(1).max(MAX_TYPED_ANSWER_LENGTH),
});

/**
 * Validates a timed-out answer: the student let the time run out. Strict, and
 * `timedOut` can only be `true`, so it never mixes with a choice or a text.
 */
export const timedOutSubmissionSchema = z.strictObject({
  ...submissionBase,
  timedOut: z.literal(true),
});

/**
 * Validates an answer received from the browser: exactly one of
 * `choiceIndex`, `typed` or `timedOut`.
 */
export const answerSubmissionSchema = z.union([
  choiceSubmissionSchema,
  typedSubmissionSchema,
  timedOutSubmissionSchema,
]);
