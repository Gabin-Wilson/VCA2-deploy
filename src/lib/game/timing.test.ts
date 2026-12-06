import { describe, expect, it } from "vitest";

import { ANSWER_TIME_LIMIT_MS, DEFAULT_GAME_SPEED, GAME_SPEED_FACTORS } from "@/lib/config/game";

import { gameTiming, parseGameSpeed } from "./timing";

describe("gameTiming", () => {
  it("keeps the base duration at normal speed", () => {
    expect(gameTiming("normal")).toEqual({
      answerTimeLimitMs: ANSWER_TIME_LIMIT_MS,
    });
  });

  it("scales the answer time with the speed", () => {
    const fast = gameTiming("fast");
    const slow = gameTiming("slow");
    expect(fast.answerTimeLimitMs).toBe(Math.round(ANSWER_TIME_LIMIT_MS * GAME_SPEED_FACTORS.fast));
    expect(fast.answerTimeLimitMs!).toBeLessThan(slow.answerTimeLimitMs!);
  });

  it("has no time limit without time", () => {
    expect(gameTiming("none").answerTimeLimitMs).toBeNull();
  });
});

describe("parseGameSpeed", () => {
  it("reads a known speed", () => {
    expect(parseGameSpeed("none")).toBe("none");
  });

  it("falls back to the default for anything else, a missing column included", () => {
    expect(parseGameSpeed(undefined)).toBe(DEFAULT_GAME_SPEED);
    expect(parseGameSpeed("turbo")).toBe(DEFAULT_GAME_SPEED);
  });
});
