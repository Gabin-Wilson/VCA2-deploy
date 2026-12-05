/**
 * Shapes of the course lessons ("notions"). Type-only: safe to import from
 * the browser. A lesson holds course content, not answers, so it may be shown
 * to students of a published course at any time.
 */

/** A revision sheet about one notion of the course. */
export interface Lesson {
  id: string;
  title: string;
  /** A few sentences that explain the notion. */
  summary: string;
  /** Short facts to remember, in reading order. */
  keyPoints: string[];
  /** A worked example; empty when there is none. */
  example: string;
  /** A common mistake to avoid; empty when there is none. */
  pitfall: string;
  /** Rank of the lesson in the course, smallest first. */
  position: number;
}

/** A lesson as listed in a table of contents. */
export type LessonSummary = Pick<Lesson, "id" | "title">;
