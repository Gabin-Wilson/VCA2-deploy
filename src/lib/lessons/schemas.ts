import { z } from "zod";

import {
  MAX_COURSE_OVERVIEW_LENGTH,
  MAX_LESSON_EXAMPLE_LENGTH,
  MAX_LESSON_KEY_POINT_LENGTH,
  MAX_LESSON_KEY_POINTS,
  MAX_LESSON_PITFALL_LENGTH,
  MAX_LESSON_SUMMARY_LENGTH,
  MAX_LESSON_TITLE_LENGTH,
} from "@/lib/config/lessons";

/**
 * Splits the key points textarea into one point per non-empty line. Leading
 * bullets ("-", "•", "*") typed by the teacher are dropped.
 */
export function splitKeyPoints(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
    .filter((line) => line.length > 0);
}

/**
 * Validates a lesson written or edited by the teacher. Messages are in French
 * because the teacher sees them.
 */
export const lessonInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Le titre de la notion est obligatoire.")
    .max(
      MAX_LESSON_TITLE_LENGTH,
      `Le titre ne doit pas dépasser ${MAX_LESSON_TITLE_LENGTH} caractères.`,
    ),
  summary: z
    .string()
    .trim()
    .min(1, "Le résumé de la notion est obligatoire.")
    .max(
      MAX_LESSON_SUMMARY_LENGTH,
      `Le résumé ne doit pas dépasser ${MAX_LESSON_SUMMARY_LENGTH} caractères.`,
    ),
  keyPoints: z
    .array(
      z
        .string()
        .max(
          MAX_LESSON_KEY_POINT_LENGTH,
          `Un point clé ne doit pas dépasser ${MAX_LESSON_KEY_POINT_LENGTH} caractères.`,
        ),
    )
    .max(MAX_LESSON_KEY_POINTS, `Au plus ${MAX_LESSON_KEY_POINTS} points clés.`),
  example: z
    .string()
    .trim()
    .max(
      MAX_LESSON_EXAMPLE_LENGTH,
      `L'exemple ne doit pas dépasser ${MAX_LESSON_EXAMPLE_LENGTH} caractères.`,
    ),
  pitfall: z
    .string()
    .trim()
    .max(
      MAX_LESSON_PITFALL_LENGTH,
      `Le piège ne doit pas dépasser ${MAX_LESSON_PITFALL_LENGTH} caractères.`,
    ),
});

/** A validated lesson, ready to store. */
export type LessonInput = z.infer<typeof lessonInputSchema>;

/** Validates the course overview edited by the teacher; it may be empty. */
export const overviewSchema = z
  .string()
  .trim()
  .max(
    MAX_COURSE_OVERVIEW_LENGTH,
    `La synthèse ne doit pas dépasser ${MAX_COURSE_OVERVIEW_LENGTH} caractères.`,
  );

/** A lesson id taken from a URL or a form; anything else is treated as unknown. */
export const lessonIdSchema = z.uuid();
