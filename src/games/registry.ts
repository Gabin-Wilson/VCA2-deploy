import type { GameDefinition } from "@/lib/game/contract";

import { quizChrono } from "./quiz-chrono";
import { survival } from "./survival";
import { fallingAnswers } from "./falling-answers";
import { asteroids } from "./asteroids";
import { arrowWords } from "./arrow-words";

/**
 * Registry of the mini-games. To add a game: create `src/games/<id>/` with a
 * component that implements `GameProps`, add its id to `GAME_IDS` in
 * `src/lib/config/game.ts`, add its `GAME_META` entry there (answerFormats,
 * minQuestions, input) and its `GAME_LABELS` entry, give it a tile in
 * `src/components/play/game-visual.tsx`, add its illustration in
 * `src/components/illustrations/games/` and register it in `GAME_ILLUSTRATIONS`
 * (`src/components/illustrations/game-illustration.tsx`), then add a `GameDefinition` entry to
 * this array. Nothing else needs to change.
 */
export const GAMES: GameDefinition[] = [
  quizChrono,
  survival,
  fallingAnswers,
  asteroids,
  arrowWords,
];

/** Finds a registered game by id, or `undefined` when unknown. */
export function getGame(id: string): GameDefinition | undefined {
  return GAMES.find((game) => game.id === id);
}
