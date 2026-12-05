import { describe, expect, it } from "vitest";

import {
  ANSWER_TIME_LIMIT_MS,
  DEFAULT_GAME_SPEED,
  FALLING_DURATION_MS,
  FALLING_STAGGER_MS,
  GAME_SPEED_FACTORS,
} from "@/lib/config/game";

import { gameTiming, parseGameSpeed } from "./timing";

describe("gameTiming", () => {
  it("keeps the base durations at normal speed", () => {
    expect(gameTiming("normal")).toEqual({
      answerTimeLimitMs: ANSWER_TIME_LIMIT_MS,
      fallingDurationMs: FALLING_DURATION_MS,
      fallingStaggerMs: FALLING_STAGGER_MS,
    });
  });

  it("scales every duration with the speed", () => {
    const fast = gameTiming("fast");
    const slow = gameTiming("slow");
    expect(fast.answerTimeLimitMs).toBe(Math.round(ANSWER_TIME_LIMIT_MS * GAME_SPEED_FACTORS.fast));
    expect(slow.fallingDurationMs).toBe(Math.round(FALLING_DURATION_MS * GAME_SPEED_FACTORS.slow));
    expect(fast.answerTimeLimitMs!).toBeLessThan(slow.answerTimeLimitMs!);
  });

  it("has no time limit without time, and falls at the slow pace", () => {
    const none = gameTiming("none");
    expect(none.answerTimeLimitMs).toBeNull();
    expect(none.fallingDurationMs).toBe(gameTiming("slow").fallingDurationMs);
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
