import type { ComponentType } from "react";

import type { GameId, GameMeta } from "@/lib/config/game";

import type { CrosswordLayout } from "./crossword";
import type { GameTiming } from "./timing";
import type { AnswerResult, AnswerSubmission, PublicQuestion, TypedAttempt } from "./types";

/** What a mini-game reports when its run ends. */
export interface GameSummary {
  points: number;
}

/** Props the game engine gives to every mini-game component. */
export interface GameProps {
  questions: PublicQuestion[];
  /**
   * Sends an answer to the server and resolves with its verdict. A timed game
   * also sends `{ timedOut: true }` when the time runs out, to get the verdict
   * of the missed question (ADR 0013).
   */
  submitAnswer(answer: AnswerSubmission): Promise<AnswerResult>;
  /**
   * Tries a typed answer without spending the question (ADR 0020), in the
   * games of `RETRY_GAME_IDS`: resolves with the verdict when the answer is
   * right (it is then recorded like `submitAnswer`), or with `null` when it is
   * wrong (nothing recorded, nothing revealed). Absent elsewhere.
   */
  tryAnswer?(answer: TypedAttempt): Promise<AnswerResult | null>;
  /** Called once when the run is over. */
  onFinish(summary: GameSummary): void;
  /**
   * Durations to play with, from the speed the teacher set for the course
   * (ADR 0015). A game without a timer ignores them; with
   * `answerTimeLimitMs: null` nothing may run out.
   */
  timing: GameTiming;
  /** Grid laid out by the server for "Mots fléchés" (ADR 0016); absent for the other games. */
  crossword?: CrosswordLayout;
}

/**
 * Registration data of a mini-game. The requirements (`answerFormats`,
 * `minQuestions`, `input`) come from `GAME_META` so the server can read them.
 */
export interface GameDefinition extends GameMeta {
  id: GameId;
  /** Display name (French UI text). */
  name: string;
  /** One-line description (French UI text). */
  description: string;
  component: ComponentType<GameProps>;
}
