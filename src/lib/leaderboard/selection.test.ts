import { describe, expect, it } from "vitest";

import { GAME_LABELS, GLOBAL_LABEL } from "@/lib/config/leaderboard";

import { leaderboardOptions, resolveSelection } from "./selection";

describe("leaderboardOptions", () => {
  it("puts global first then follows the given order", () => {
    const options = leaderboardOptions(["survival", "quiz-chrono"]);
    expect(options).toEqual([
      { value: "global", label: GLOBAL_LABEL },
      { value: "survival", label: GAME_LABELS.survival },
      { value: "quiz-chrono", label: GAME_LABELS["quiz-chrono"] },
    ]);
  });
});

describe("resolveSelection", () => {
  it("keeps global and offered games", () => {
    expect(resolveSelection("global", ["survival"])).toBe("global");
    expect(resolveSelection("survival", ["survival"])).toBe("survival");
  });

  it("falls back to global for a game that is not offered", () => {
    expect(resolveSelection("asteroids", ["survival"])).toBe("global");
    expect(resolveSelection("nope" as never, ["survival"])).toBe("global");
  });
});
