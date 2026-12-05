import type { ComponentType } from "react";

import type { GameId } from "@/lib/config/game";

import type { AnswerResult, AnswerSubmission, PublicQuestion } from "./types";

/** What a mini-game reports when its run ends. */
export interface GameSummary {
  points: number;
}

/** Props the game engine gives to every mini-game component. */
export interface GameProps {
  questions: PublicQuestion[];
  /** Sends an answer to the server and resolves with its verdict. */
  submitAnswer(answer: AnswerSubmission): Promise<AnswerResult>;
  /** Called once when the run is over. */
  onFinish(summary: GameSummary): void;
}

/** Registration data of a mini-game. */
export interface GameDefinition {
  id: GameId;
  /** Display name (French UI text). */
  name: string;
  /** One-line description (French UI text). */
  description: string;
  component: ComponentType<GameProps>;
}
