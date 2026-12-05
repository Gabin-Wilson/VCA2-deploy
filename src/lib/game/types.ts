import { z } from "zod";

import { CHOICES_PER_QUESTION } from "@/lib/config/generation";

export type { Difficulty } from "@/lib/config/game";
import type { AnswerFormat } from "@/lib/config/answers";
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

/** An answer sent by the student. */
export interface AnswerSubmission {
  questionId: string;
  choiceIndex: number;
  elapsedMs: number;
}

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

/** Validates an answer received from the browser. */
export const answerSubmissionSchema = z.object({
  questionId: z.string().min(1),
  choiceIndex: z
    .number()
    .int()
    .min(0)
    .max(CHOICES_PER_QUESTION - 1),
  elapsedMs: z.number().int().min(0),
});
