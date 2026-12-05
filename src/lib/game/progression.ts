import type { AnswerFormat } from "@/lib/config/answers";
import { GAME_META, type GameId, QUESTIONS_PER_RUN } from "@/lib/config/game";

import type { Difficulty, PublicQuestion, Question } from "./types";

/**
 * Orders questions from easiest to hardest, shuffling within each level
 * (Fisher-Yates). The input is never mutated.
 *
 * @param random Source of numbers in [0, 1); inject a stub in tests.
 */
export function orderByDifficulty<T extends { difficulty: Difficulty }>(
  questions: readonly T[],
  random: () => number = Math.random,
): T[] {
  const copy = [...questions];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Stable sort: the shuffle order survives inside each difficulty level.
  return copy.sort((a, b) => a.difficulty - b.difficulty);
}

/**
 * Strips the answer and the explanation. The object is built field by field
 * so a field added to `Question` later is not leaked by accident.
 */
export function toPublicQuestion(question: Question): PublicQuestion {
  return {
    id: question.id,
    prompt: question.prompt,
    choices: [...question.choices],
    difficulty: question.difficulty,
    answerFormat: question.answerFormat,
  };
}

/**
 * Selects the questions of one run: only those whose answer format the game
 * accepts; survival plays them all, "Mots fléchés" gets them all to pick its
 * grid words from, the other games play the first `QUESTIONS_PER_RUN` of the
 * ordered list (easiest first).
 */
export function questionsForGame<T extends { difficulty: Difficulty; answerFormat: AnswerFormat }>(
  gameId: GameId,
  questions: readonly T[],
  random: () => number = Math.random,
): T[] {
  const accepted = GAME_META[gameId].answerFormats;
  const ordered = orderByDifficulty(
    questions.filter((question) => accepted.includes(question.answerFormat)),
    random,
  );
  return gameId === "survival" || gameId === "arrow-words"
    ? ordered
    : ordered.slice(0, QUESTIONS_PER_RUN);
}
