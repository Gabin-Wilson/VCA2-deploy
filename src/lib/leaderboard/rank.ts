import type { GameId } from "@/lib/config/game";
import type { ScoreRow } from "@/lib/supabase/types";

/** One line of a leaderboard. */
export interface RankedEntry {
  /** 1-based rank; players with equal points share it. */
  rank: number;
  playerId: string;
  nickname: string;
  points: number;
}

/** The part of a Supabase Realtime `postgres_changes` payload that the leaderboard uses. */
export type ScoreChange =
  | { eventType: "INSERT" | "UPDATE"; new: ScoreRow }
  | { eventType: "DELETE"; old: Partial<Pick<ScoreRow, "player_id" | "game_id">> };

interface Candidate {
  playerId: string;
  nickname: string;
  points: number;
  /** ISO timestamp used as tie-break: the earlier one wins. */
  at: string;
}

function toRanked(candidates: Candidate[]): RankedEntry[] {
  // ISO 8601 strings in a single format sort chronologically as text.
  const sorted = [...candidates].sort(
    (a, b) => b.points - a.points || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0),
  );
  let rank = 0;
  return sorted.map((entry, index) => {
    if (index === 0 || entry.points !== sorted[index - 1].points) rank = index + 1;
    return { rank, playerId: entry.playerId, nickname: entry.nickname, points: entry.points };
  });
}

/**
 * Ranks score rows. With `gameId`, ranks that game by best points; without it,
 * ranks players by the sum of their best points across games, using the
 * nickname of their most recent row. Ties are ordered by earlier `updated_at`
 * and share the same rank.
 */
export function rankScores(
  rows: readonly ScoreRow[],
  options: { gameId?: GameId } = {},
): RankedEntry[] {
  if (options.gameId) {
    return toRanked(
      rows
        .filter((r) => r.game_id === options.gameId)
        .map((r) => ({
          playerId: r.player_id,
          nickname: r.nickname,
          points: r.best_points,
          at: r.updated_at,
        })),
    );
  }

  const byPlayer = new Map<string, Candidate>();
  for (const r of rows) {
    const current = byPlayer.get(r.player_id);
    if (!current) {
      byPlayer.set(r.player_id, {
        playerId: r.player_id,
        nickname: r.nickname,
        points: r.best_points,
        at: r.updated_at,
      });
      continue;
    }
    current.points += r.best_points;
    if (r.updated_at > current.at) {
      current.at = r.updated_at;
      current.nickname = r.nickname;
    }
  }
  return toRanked([...byPlayer.values()]);
}

/**
 * Merges a realtime change into the row list, keyed by player and game.
 * Returns a new array; the input is left untouched.
 */
export function applyScoreChange(rows: readonly ScoreRow[], change: ScoreChange): ScoreRow[] {
  const same = (player?: string, game?: string) => (r: ScoreRow) =>
    r.player_id === player && r.game_id === game;

  if (change.eventType === "DELETE") {
    return rows.filter((r) => !same(change.old.player_id, change.old.game_id)(r));
  }
  const incoming = change.new;
  const rest = rows.filter((r) => !same(incoming.player_id, incoming.game_id)(r));
  return [...rest, incoming];
}
