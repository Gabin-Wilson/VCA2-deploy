import { z } from "zod";

import { CHOICES_PER_QUESTION, DIFFICULTY_LEVELS } from "@/lib/config/generation";
import {
  MAX_CHOICE_EXPLANATION_LENGTH,
  MAX_COURSE_OVERVIEW_LENGTH,
  MAX_LESSON_EXAMPLE_LENGTH,
  MAX_LESSON_KEY_POINT_LENGTH,
  MAX_LESSON_KEY_POINTS,
  MAX_LESSON_PITFALL_LENGTH,
  MAX_LESSON_SUMMARY_LENGTH,
  MAX_LESSON_TITLE_LENGTH,
} from "@/lib/config/lessons";
import type { Question } from "@/lib/game/types";
import type { Lesson } from "@/lib/lessons/types";

/**
 * A question produced by the model, before it gets a database id. Its lesson
 * is named by the key the model gave it (`lessonKey`), resolved to an id when
 * the lessons are stored.
 */
export type GeneratedQuestion = Omit<Question, "id" | "lessonId"> & { lessonKey: string | null };

/** A lesson produced by the model, before it gets a database id and a position. */
export type GeneratedLesson = Omit<Lesson, "id" | "position"> & {
  /** Key the model gave the lesson; questions refer to it. */
  key: string;
};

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
  choiceExplanations: z
    .array(z.string())
    .length(CHOICES_PER_QUESTION)
    .describe(
      "Pour chaque réponse de choices, dans le même ordre, une phrase qui dit pourquoi elle est juste ou fausse.",
    ),
  difficulty: z
    .int()
    .min(minDifficulty)
    .max(maxDifficulty)
    .describe("Difficulté : 1 facile, 2 moyenne, 3 difficile."),
  lessonKey: z
    .string()
    .describe("Clé de la notion que la question vérifie : une notion existante ou nouvelle."),
});

/** Shape of one lesson ("notion") as requested from the model. */
export const modelLessonSchema = z.object({
  key: z.string().describe("Clé courte et unique de la nouvelle notion : N1, N2, N3…"),
  title: z.string().describe("Titre court de la notion."),
  summary: z
    .string()
    .describe("Explication de la notion en quelques phrases claires, pour un élève."),
  keyPoints: z.array(z.string()).describe("Trois à cinq points clés à retenir, une phrase chacun."),
  example: z.string().describe("Un exemple concret tiré du cours, ou une chaîne vide."),
  pitfall: z.string().describe("Une erreur fréquente à éviter, ou une chaîne vide."),
});

/** Whole structured output requested from the model. */
export const modelOutputSchema = z.object({
  overview: z
    .string()
    .describe("Synthèse du cours entier en un ou deux paragraphes, ou une chaîne vide."),
  lessons: z.array(modelLessonSchema),
  questions: z.array(modelQuestionSchema),
});

/**
 * Loose envelope used to read the model output: only the question list is
 * required, so one malformed item does not discard the valid ones, and an
 * output without lessons still yields questions.
 */
export const modelOutputEnvelopeSchema = z.object({
  overview: z.unknown().optional(),
  lessons: z.array(z.unknown()).optional(),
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

/** Optional fields of a question: when malformed they are dropped, not the question. */
const choiceExplanationsSchema = z.array(z.string()).length(CHOICES_PER_QUESTION);
const lessonKeySchema = trimmedText.min(1);

/** Cuts a text to `max` characters, so an overlong field shortens instead of failing. */
function clip(text: string, max: number): string {
  return text.length > max ? text.slice(0, max).trimEnd() : text;
}

/** Stricter check of one lesson; text fields are trimmed, then clipped. */
const storedLessonSchema = z.object({
  key: trimmedText.min(1),
  title: trimmedText.min(1).transform((v) => clip(v, MAX_LESSON_TITLE_LENGTH)),
  summary: trimmedText.min(1).transform((v) => clip(v, MAX_LESSON_SUMMARY_LENGTH)),
  keyPoints: z.array(z.string()).transform((points) =>
    points
      .map((point) => clip(point.trim(), MAX_LESSON_KEY_POINT_LENGTH))
      .filter((point) => point.length > 0)
      .slice(0, MAX_LESSON_KEY_POINTS),
  ),
  example: trimmedText.transform((v) => clip(v, MAX_LESSON_EXAMPLE_LENGTH)),
  pitfall: trimmedText.transform((v) => clip(v, MAX_LESSON_PITFALL_LENGTH)),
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
    const record = item as Record<string, unknown>;
    const explanations = choiceExplanationsSchema.safeParse(record.choiceExplanations);
    const lessonKey = lessonKeySchema.safeParse(record.lessonKey);
    questions.push({
      ...result.data,
      difficulty: result.data.difficulty as GeneratedQuestion["difficulty"],
      choiceExplanations: explanations.success
        ? explanations.data.map((text) => clip(text.trim(), MAX_CHOICE_EXPLANATION_LENGTH))
        : [],
      lessonKey: lessonKey.success ? lessonKey.data : null,
    });
  }
  return { questions, rejected };
}

/** Result of `validateGeneratedLessons`. */
export interface ValidatedLessons {
  /** New lessons safe to store, in the model's order. */
  lessons: GeneratedLesson[];
  /** Items dropped: invalid, with a taken key or title, or beyond `maxCount`. */
  rejected: number;
}

/**
 * Keeps the usable new lessons of a model output. A lesson is dropped when it
 * is malformed, when its key is reserved (an existing lesson) or repeated,
 * when its title repeats an earlier one, or past `maxCount`.
 *
 * @param items - The `lessons` array of the model output, unvalidated.
 * @param options.reservedKeys - Keys of the lessons already in the course.
 * @param options.reservedTitles - Titles of the lessons already in the course.
 * @param options.maxCount - Most new lessons to keep.
 */
export function validateGeneratedLessons(
  items: readonly unknown[],
  options: { reservedKeys: Iterable<string>; reservedTitles: Iterable<string>; maxCount: number },
): ValidatedLessons {
  const keys = new Set(options.reservedKeys);
  const titles = new Set(Array.from(options.reservedTitles, normalizeText));
  const lessons: GeneratedLesson[] = [];
  let rejected = 0;
  for (const item of items) {
    const result = storedLessonSchema.safeParse(item);
    if (!result.success || lessons.length >= options.maxCount) {
      rejected += 1;
      continue;
    }
    const title = normalizeText(result.data.title);
    if (keys.has(result.data.key) || titles.has(title)) {
      rejected += 1;
      continue;
    }
    keys.add(result.data.key);
    titles.add(title);
    lessons.push(result.data);
  }
  return { lessons, rejected };
}

/**
 * Reads the overview of a model output: trimmed and clipped text, or an empty
 * string when it is missing or not text.
 */
export function readGeneratedOverview(value: unknown): string {
  return typeof value === "string" ? clip(value.trim(), MAX_COURSE_OVERVIEW_LENGTH) : "";
}
