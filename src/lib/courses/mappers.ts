import type { Difficulty, Question } from "@/lib/game/types";
import type { QuestionRow } from "@/lib/supabase/types";

/**
 * Converts a `questions` row into the shared `Question` shape. The database
 * checks guarantee the difficulty range, so the cast only narrows the type.
 */
export function rowToQuestion(row: QuestionRow): Question {
  return {
    id: row.id,
    prompt: row.prompt,
    choices: [...row.choices],
    correctIndex: row.correct_index,
    explanation: row.explanation,
    difficulty: row.difficulty as Difficulty,
    answerFormat: row.answer_format,
    lessonId: row.lesson_id,
    choiceExplanations: [...row.choice_explanations],
  };
}
