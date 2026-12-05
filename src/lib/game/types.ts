import { z } from "zod";

import { CHOICES_PER_QUESTION } from "@/lib/config/generation";

export type { Difficulty } from "@/lib/config/game";
import type { Difficulty } from "@/lib/config/game";

/** A question as stored on the server, with its answer. Never sent as is to the browser. */
export interface Question {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  difficulty: Difficulty;
}

/** A question as shown to the student: no answer, no explanation. */
export type PublicQuestion = Omit<Question, "correctIndex" | "explanation">;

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
