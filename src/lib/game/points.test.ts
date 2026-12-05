import { describe, expect, it } from "vitest";

import { ANSWER_TIME_LIMIT_MS } from "@/lib/config/game";

import { computePoints } from "./points";

describe("computePoints", () => {
  it("gives nothing for a wrong answer", () => {
    expect(computePoints({ correct: false, difficulty: 3, elapsedMs: 0 })).toBe(0);
  });

  it("adds the full bonus for an instant answer", () => {
    expect(computePoints({ correct: true, difficulty: 1, elapsedMs: 0 })).toBe(150);
    expect(computePoints({ correct: true, difficulty: 3, elapsedMs: 0 })).toBe(450);
  });

  it("gives only the base points at the time limit", () => {
    expect(computePoints({ correct: true, difficulty: 2, elapsedMs: ANSWER_TIME_LIMIT_MS })).toBe(
      200,
    );
  });

  it("scales the bonus linearly", () => {
    expect(
      computePoints({ correct: true, difficulty: 2, elapsedMs: ANSWER_TIME_LIMIT_MS / 2 }),
    ).toBe(250);
  });

  it("clamps out-of-range times", () => {
    expect(computePoints({ correct: true, difficulty: 1, elapsedMs: -500 })).toBe(150);
    expect(
      computePoints({ correct: true, difficulty: 1, elapsedMs: 10 * ANSWER_TIME_LIMIT_MS }),
    ).toBe(100);
  });
});
