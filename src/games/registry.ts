import type { GameDefinition } from "@/lib/game/contract";

/**
 * Registry of the mini-games. To add a game: create `src/games/<id>/` with a
 * component that implements `GameProps`, add its id to `GAME_IDS` in
 * `src/lib/config/game.ts`, then add a `GameDefinition` entry to this array.
 * Nothing else needs to change.
 */
export const GAMES: GameDefinition[] = [];

/** Finds a registered game by id, or `undefined` when unknown. */
export function getGame(id: string): GameDefinition | undefined {
  return GAMES.find((game) => game.id === id);
}
