import type { Lesson } from "./types";

/** The part of an answer verdict that tells which lesson to review. */
export interface LessonVerdict {
  correct: boolean;
  lesson: Lesson | null;
}

/**
 * Lessons to review after a run: the lessons of the wrongly answered
 * questions, each once, in the order the mistakes happened.
 */
export function collectLessonsToReview(verdicts: readonly LessonVerdict[]): Lesson[] {
  const seen = new Set<string>();
  const lessons: Lesson[] = [];
  for (const verdict of verdicts) {
    if (verdict.correct || !verdict.lesson || seen.has(verdict.lesson.id)) continue;
    seen.add(verdict.lesson.id);
    lessons.push(verdict.lesson);
  }
  return lessons;
}
