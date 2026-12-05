import { z } from "zod";

import {
  MAX_CHOICE_LENGTH,
  MAX_COURSE_TITLE_LENGTH,
  MAX_EXPLANATION_LENGTH,
  MAX_PROMPT_LENGTH,
} from "@/lib/config/courses";
import { CHOICES_PER_QUESTION, DIFFICULTY_LEVELS } from "@/lib/config/generation";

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
});

/** A validated question, ready to store. */
export type QuestionInput = z.infer<typeof questionInputSchema>;
