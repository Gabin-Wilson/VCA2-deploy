import { z } from "zod";

import {
  MAX_CHOICE_LENGTH,
  MAX_COURSE_TITLE_LENGTH,
  MAX_EXPLANATION_LENGTH,
  MAX_PROMPT_LENGTH,
} from "@/lib/config/courses";
import { GAME_IDS, GAME_SPEEDS } from "@/lib/config/game";
import { CHOICES_PER_QUESTION, DIFFICULTY_LEVELS } from "@/lib/config/generation";
import { MAX_CHOICE_EXPLANATION_LENGTH } from "@/lib/config/lessons";

/** Validates a course title typed by the teacher. Messages are shown as is. */
export const courseTitleSchema = z
  .string()
  .trim()
  .min(1, "Le titre du cours est obligatoire.")
  .max(
    MAX_COURSE_TITLE_LENGTH,
    `Le titre ne doit pas dépasser ${MAX_COURSE_TITLE_LENGTH} caractères.`,
  );

/**
 * Validates a question written or edited by the teacher: the shape stored in
 * the `questions` table, in camelCase. Messages are in French because the
 * teacher sees them.
 */
export const questionInputSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, "L'énoncé est obligatoire.")
    .max(MAX_PROMPT_LENGTH, `L'énoncé ne doit pas dépasser ${MAX_PROMPT_LENGTH} caractères.`),
  choices: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Chaque choix doit être rempli.")
        .max(MAX_CHOICE_LENGTH, `Un choix ne doit pas dépasser ${MAX_CHOICE_LENGTH} caractères.`),
    )
    .length(CHOICES_PER_QUESTION, `Il faut exactement ${CHOICES_PER_QUESTION} choix.`),
  correctIndex: z
    .number()
    .int()
    .min(0, "La bonne réponse est invalide.")
    .max(CHOICES_PER_QUESTION - 1, "La bonne réponse est invalide."),
  explanation: z
    .string()
    .trim()
    .max(
      MAX_EXPLANATION_LENGTH,
      `L'explication ne doit pas dépasser ${MAX_EXPLANATION_LENGTH} caractères.`,
    ),
  difficulty: z.literal([...DIFFICULTY_LEVELS], "La difficulté est invalide."),
  /** Lesson of the question; the caller checks it belongs to the course. */
  lessonId: z.uuid("La notion est invalide.").nullable().default(null),
  /** One explanation per choice, or none: all blank means none. */
  choiceExplanations: z
    .array(
      z
        .string()
        .trim()
        .max(
          MAX_CHOICE_EXPLANATION_LENGTH,
          `Une explication de choix ne doit pas dépasser ${MAX_CHOICE_EXPLANATION_LENGTH} caractères.`,
        ),
    )
    .refine(
      (list) => list.length === 0 || list.length === CHOICES_PER_QUESTION,
      "Les explications des choix sont invalides.",
    )
    .transform((list) => (list.every((text) => text === "") ? [] : list))
    .default([]),
});

/** A validated question, ready to store. */
export type QuestionInput = z.infer<typeof questionInputSchema>;

/**
 * Validates the ids of the mini-games a teacher hides from students: known
 * game ids only, duplicates removed.
 */
export const disabledGamesSchema = z
  .array(z.enum(GAME_IDS, "Ce jeu n'existe pas."))
  .transform((ids) => [...new Set(ids)]);

/** Validates the speed of the timed games a teacher picks for a course. */
export const gameSpeedSchema = z.enum(GAME_SPEEDS, "Cette vitesse n'existe pas.");
