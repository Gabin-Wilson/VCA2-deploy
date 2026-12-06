import type { GameId } from "@/lib/config/game";
import { GAME_LABELS, GLOBAL_LABEL } from "@/lib/config/leaderboard";

/** Board shown by the leaderboard: all games together, or one game. */
export type LeaderboardSelection = "global" | GameId;

/**
 * Resolves a requested selection against the games a course offers.
 * An unknown game falls back to the global board.
 */
export function resolveSelection(
  selection: LeaderboardSelection,
  gameIds: readonly GameId[],
): LeaderboardSelection {
  return selection !== "global" && gameIds.includes(selection) ? selection : "global";
}

/** Options of the board selector: the global board first, then the games in order. */
export function leaderboardOptions(
  gameIds: readonly GameId[],
): { value: LeaderboardSelection; label: string }[] {
  return [
    { value: "global", label: GLOBAL_LABEL },
    ...gameIds.map((id) => ({ value: id, label: GAME_LABELS[id] })),
  ];
}
