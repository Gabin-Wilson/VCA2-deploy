import { describe, expect, it } from "vitest";

import type { ScoreRow } from "@/lib/supabase/types";

import { applyScoreChange, rankScores } from "./rank";

function row(
  player: string,
  game: string,
  points: number,
  at: string,
  nickname = player,
): ScoreRow {
  return {
    course_id: "c",
    player_id: player,
    nickname,
    game_id: game,
    best_points: points,
    updated_at: `2026-01-01T00:00:${at}Z`,
  };
}

describe("rankScores", () => {
  it("orders a game by points then earlier update, ties share a rank", () => {
    const rows = [
      row("a", "asteroids", 100, "05"),
      row("b", "asteroids", 300, "09"),
      row("c", "asteroids", 100, "01"),
      row("d", "quiz-chrono", 999, "01"),
    ];
    const ranked = rankScores(rows, { gameId: "asteroids" });
    expect(ranked.map((e) => e.playerId)).toEqual(["b", "c", "a"]);
    expect(ranked.map((e) => e.rank)).toEqual([1, 2, 2]);
  });

  it("sums points per player across games for the global board", () => {
    const rows = [
      row("a", "asteroids", 100, "01", "old"),
      row("a", "quiz-chrono", 250, "09", "new"),
      row("b", "asteroids", 300, "02"),
    ];
    const ranked = rankScores(rows);
    expect(ranked).toEqual([
      { rank: 1, playerId: "a", nickname: "new", points: 350 },
      { rank: 2, playerId: "b", nickname: "b", points: 300 },
    ]);
  });

  it("returns an empty list without rows", () => {
    expect(rankScores([])).toEqual([]);
  });
});

describe("applyScoreChange", () => {
  const base = [row("a", "asteroids", 100, "01")];

  it("inserts a new row", () => {
    const next = applyScoreChange(base, {
      eventType: "INSERT",
      new: row("b", "asteroids", 5, "02"),
    });
    expect(next).toHaveLength(2);
  });

  it("replaces a row with the same player and game on update", () => {
    const next = applyScoreChange(base, {
      eventType: "UPDATE",
      new: row("a", "asteroids", 400, "03"),
    });
    expect(next).toHaveLength(1);
    expect(next[0].best_points).toBe(400);
  });

  it("removes the row on delete", () => {
    const next = applyScoreChange(base, {
      eventType: "DELETE",
      old: { player_id: "a", game_id: "asteroids" },
    });
    expect(next).toEqual([]);
  });

  it("does not mutate its input", () => {
    applyScoreChange(base, { eventType: "DELETE", old: { player_id: "a", game_id: "asteroids" } });
    expect(base).toHaveLength(1);
  });
});
