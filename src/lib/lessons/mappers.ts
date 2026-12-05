import type { LessonRow } from "@/lib/supabase/types";

import type { Lesson } from "./types";

/** Converts a `lessons` row into the shared `Lesson` shape. */
export function rowToLesson(row: LessonRow): Lesson {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    keyPoints: [...row.key_points],
    example: row.example,
    pitfall: row.pitfall,
    position: row.position,
  };
}
