import { describe, expect, it } from "vitest";

import { GAME_LABELS, GLOBAL_LABEL } from "@/lib/config/leaderboard";

import { leaderboardOptions, resolveSelection } from "./selection";

describe("leaderboardOptions", () => {
  it("puts global first then follows the given order", () => {
    const options = leaderboardOptions(["asteroids", "quiz-chrono"]);
    expect(options).toEqual([
      { value: "global", label: GLOBAL_LABEL },
      { value: "asteroids", label: GAME_LABELS.asteroids },
      { value: "quiz-chrono", label: GAME_LABELS["quiz-chrono"] },
    ]);
  });
});

describe("resolveSelection", () => {
  it("keeps global and offered games", () => {
    expect(resolveSelection("global", ["asteroids"])).toBe("global");
    expect(resolveSelection("asteroids", ["asteroids"])).toBe("asteroids");
  });

  it("falls back to global for a game that is not offered", () => {
    expect(resolveSelection("arrow-words", ["asteroids"])).toBe("global");
    expect(resolveSelection("nope" as never, ["asteroids"])).toBe("global");
  });
});
