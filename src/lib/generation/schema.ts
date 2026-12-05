import { z } from "zod";

import { CHOICES_PER_QUESTION, DIFFICULTY_LEVELS } from "@/lib/config/generation";
import type { Question } from "@/lib/game/types";

/** A question produced by the model, before it gets a database id. */
export type GeneratedQuestion = Omit<Question, "id">;

const minDifficulty = Math.min(...DIFFICULTY_LEVELS);
const maxDifficulty = Math.max(...DIFFICULTY_LEVELS);

/**
 * Shape of one question as requested from the model. It is turned into the
 * strict JSON Schema of the structured output, so it only uses keywords that
 * the Claude API supports (no refinements, no transforms); the SDK moves
 * numeric and length bounds into descriptions, and `validateGeneratedQuestions`
 * enforces them afterwards.
 */
export const modelQuestionSchema = z.object({
  prompt: z.string().describe("Énoncé de la question, autonome et sans ambiguïté."),
  choices: z
    .array(z.string())
    .length(CHOICES_PER_QUESTION)
    .describe("Réponses proposées, une seule est correcte."),
  correctIndex: z
    .int()
    .min(0)
    .max(CHOICES_PER_QUESTION - 1)
    .describe("Position de la bonne réponse dans choices, à partir de 0."),
  explanation: z.string().describe("Explication courte de la bonne réponse."),
  difficulty: z
    .int()
    .min(minDifficulty)
    .max(maxDifficulty)
    .describe("Difficulté : 1 facile, 2 moyenne, 3 difficile."),
});

/** Whole structured output requested from the model. */
export const modelOutputSchema = z.object({
  questions: z.array(modelQuestionSchema),
});

/**
 * Loose envelope used to read the model output: only the list is required,
 * so one malformed question does not discard the valid ones.
 */
export const modelOutputEnvelopeSchema = z.object({
  questions: z.array(z.unknown()),
});

const trimmedText = z.string().trim();

/** Stricter check of one question, applied after the model answered. */
const storedQuestionSchema = z.object({
  prompt: trimmedText.min(1),
  choices: z
    .array(trimmedText.min(1))
    .length(CHOICES_PER_QUESTION)
    .refine(
      (choices) => new Set(choices.map(normalizeText)).size === choices.length,
      "Choices must be distinct",
    ),
  correctIndex: z
    .int()
    .min(0)
    .max(CHOICES_PER_QUESTION - 1),
  explanation: trimmedText,
  difficulty: z.int().refine((value) => (DIFFICULTY_LEVELS as readonly number[]).includes(value)),
});

/** Normalizes text for duplicate detection: case, accents and spacing ignored. */
function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Result of `validateGeneratedQuestions`. */
export interface ValidatedQuestions {
  /** Questions safe to store, in the model's order. */
  questions: GeneratedQuestion[];
  /** Items dropped: invalid, duplicated, or beyond `maxCount`. */
  rejected: number;
}

/**
 * Keeps the usable questions of a model output: trims text, drops items with
 * empty or repeated choices, an out-of-range answer or difficulty, and
 * questions whose prompt repeats an earlier one.
 *
 * @param items - The `questions` array of the model output, unvalidated.
 * @param maxCount - Most questions to keep; extra valid ones count as rejected.
 */
export function validateGeneratedQuestions(
  items: readonly unknown[],
  maxCount: number,
): ValidatedQuestions {
  const questions: GeneratedQuestion[] = [];
  const seenPrompts = new Set<string>();
  let rejected = 0;
  for (const item of items) {
    const result = storedQuestionSchema.safeParse(item);
    if (!result.success || questions.length >= maxCount) {
      rejected += 1;
      continue;
    }
    const key = normalizeText(result.data.prompt);
    if (seenPrompts.has(key)) {
      rejected += 1;
      continue;
    }
    seenPrompts.add(key);
    questions.push({
      ...result.data,
      difficulty: result.data.difficulty as GeneratedQuestion["difficulty"],
    });
  }
  return { questions, rejected };
}
