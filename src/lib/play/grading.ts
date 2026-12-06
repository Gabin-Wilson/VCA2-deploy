import type { AnswerFormat } from "@/lib/config/answers";
import {
  ANSWER_TIME_LIMIT_MS,
  GAME_IDS,
  GAME_META,
  isGameId,
  REVIEW_GAME_ID,
} from "@/lib/config/game";
import { DIFFICULTY_LEVELS } from "@/lib/config/generation";
import { matchesTypedAnswer } from "@/lib/game/answer-format";
import { computePoints } from "@/lib/game/points";
import type { Difficulty } from "@/lib/game/types";
import type { QuestionRow } from "@/lib/supabase/types";

/** Outcome of grading one answer. */
export interface Grade {
  correct: boolean;
  points: number;
  /** Elapsed time clamped to `[0, ANSWER_TIME_LIMIT_MS]`, the value stored in the database. */
  elapsedMs: number;
}

/** Clamps a browser-reported elapsed time to `[0, ANSWER_TIME_LIMIT_MS]` before use and storage. */
export function clampElapsed(elapsedMs: number): number {
  return Math.min(Math.max(elapsedMs, 0), ANSWER_TIME_LIMIT_MS);
}

function pointsFor(
  question: Pick<QuestionRow, "difficulty">,
  correct: boolean,
  elapsedMs: number,
): number {
  return computePoints({
    correct,
    // The database check guarantees the difficulty range, so the cast only narrows the type.
    difficulty: question.difficulty as Difficulty,
    elapsedMs,
  });
}

/**
 * Grades an answer against the stored question: correctness from
 * `correct_index`, points from `computePoints`. The elapsed time comes from
 * the browser, so it is clamped before use and storage.
 */
export function gradeAnswer(
  question: Pick<QuestionRow, "correct_index" | "difficulty">,
  choiceIndex: number,
  elapsedMs: number,
): Grade {
  const clamped = clampElapsed(elapsedMs);
  const correct = choiceIndex === question.correct_index;
  return { correct, points: pointsFor(question, correct, clamped), elapsedMs: clamped };
}

/**
 * Grades a timed-out answer: always wrong and worth nothing. The elapsed time
 * is clamped like any other before storage.
 */
export function gradeTimeout(elapsedMs: number): Grade {
  return { correct: false, points: 0, elapsedMs: clampElapsed(elapsedMs) };
}

/** Games whose runs take choices: the choice mini-games and the review. */
export const CHOICE_RUN_GAMES: readonly string[] = [
  ...GAME_IDS.filter((id) => GAME_META[id].input === "choice"),
  REVIEW_GAME_ID,
];

/**
 * Points a right answer is worth at each difficulty level, after `elapsedMs`
 * (clamped), in the order of the levels: index 0 is level 0. Lets the database
 * pick the one of the question without knowing the scoring rules
 * (`submit_choice_answer`).
 */
export function rightAnswerPointsByDifficulty(elapsedMs: number): number[] {
  const elapsed = clampElapsed(elapsedMs);
  return DIFFICULTY_LEVELS.map((difficulty) =>
    computePoints({ correct: true, difficulty, elapsedMs: elapsed }),
  );
}

/** Outcome of grading a typed answer. */
export interface TypedGrade extends Grade {
  /**
   * Index of the choice the typed text matches (the right one or a
   * distractor), `null` when it matches none.
   */
  matchedIndex: number | null;
}

/**
 * Grades a typed answer: correct when the text matches the right choice
 * under the question's answer format (see `matchesTypedAnswer`). Scoring and
 * elapsed clamping are those of `gradeAnswer`.
 *
 * @param format - `number` or `word`, the format the question was accepted for.
 */
export function gradeTypedAnswer(
  question: Pick<QuestionRow, "correct_index" | "difficulty" | "choices">,
  format: "number" | "word",
  typed: string,
  elapsedMs: number,
): TypedGrade {
  const clamped = clampElapsed(elapsedMs);
  const { choices, correct_index: correctIndex } = question;
  const correct = matchesTypedAnswer(format, typed, choices[correctIndex] ?? "");
  // The right choice first, so a duplicated choice text never reads as a distractor.
  const matchedIndex = correct
    ? correctIndex
    : choices.findIndex((choice) => matchesTypedAnswer(format, typed, choice));
  return {
    correct,
    points: pointsFor(question, correct, clamped),
    elapsedMs: clamped,
    matchedIndex: matchedIndex === -1 ? null : matchedIndex,
  };
}

/** How a submission answers: by picking a choice, by typing, or by letting the time run out. */
export type AnswerKind = "choice" | "typed" | "timeout";

const TYPED_NOT_ALLOWED = "Ce jeu ne se joue pas en tapant la réponse";
/** Refusal message for a choice sent to a typed game. */
export const CHOICE_NOT_ALLOWED = "Ce jeu demande de taper la réponse";
const FORMAT_NOT_ALLOWED = "Cette question ne peut pas être répondue en tapant";

/**
 * Tells whether a run may take this kind of answer for this question. A
 * review run takes choices only; a mini-game takes what its `GAME_META.input`
 * says, and a typed answer also needs a `number` or `word` question that the
 * game plays.
 *
 * A timeout is accepted in every run: any timed game can run out of time.
 *
 * @returns `null` when accepted, otherwise the French refusal message (HTTP 400).
 */
export function answerKindRefusal(
  gameId: string,
  kind: AnswerKind,
  answerFormat: AnswerFormat,
): string | null {
  if (kind === "timeout") return null;
  if (gameId === REVIEW_GAME_ID || !isGameId(gameId)) {
    return kind === "typed" ? TYPED_NOT_ALLOWED : null;
  }
  const meta = GAME_META[gameId];
  if (meta.input === "choice") return kind === "typed" ? TYPED_NOT_ALLOWED : null;
  if (kind === "choice") return CHOICE_NOT_ALLOWED;
  if (answerFormat === "phrase" || !meta.answerFormats.includes(answerFormat)) {
    return FORMAT_NOT_ALLOWED;
  }
  return null;
}

/**
 * Format a typed answer is graded under: the question's own format when it
 * can be typed.
 *
 * @returns `number` or `word`, `null` for a `phrase` question.
 */
export function typedGradingFormat(answerFormat: AnswerFormat): "number" | "word" | null {
  return answerFormat === "phrase" ? null : answerFormat;
}
