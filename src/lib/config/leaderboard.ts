/**
 * Settings of the live leaderboards. Adjust them here, not in the components.
 */

import type { GameId } from "./game";

/** French display name of each mini-game. Kept here so client code need not import the game registry. */
export const GAME_LABELS: Record<GameId, string> = {
  "quiz-chrono": "Quiz chrono",
  survival: "Survie",
  "falling-answers": "Réponses qui tombent",
  asteroids: "Astéroïdes",
  "arrow-words": "Mots fléchés",
};

/** Label of the all-games leaderboard tab. */
export const GLOBAL_LABEL = "Global";

/** Rows shown by the leaderboard embedded in the player page. */
export const LEADERBOARD_SIZE_EMBEDDED = 10;

/** Rows shown by each board of the projectable page. */
export const LEADERBOARD_SIZE_PROJECTED = 15;
