import { describe, expect, it } from "vitest";

import { isGameOver, nextLives } from "./lives";

describe("nextLives", () => {
  it("keeps lives on a correct answer", () => {
    expect(nextLives(3, true)).toBe(3);
  });

  it("removes one life on a wrong answer", () => {
    expect(nextLives(3, false)).toBe(2);
  });

  it("never goes below zero", () => {
    expect(nextLives(0, false)).toBe(0);
  });
});

describe("isGameOver", () => {
  it("is over when no life is left", () => {
    expect(isGameOver(0, 0, 10)).toBe(true);
  });

  it("is over after the last question", () => {
    expect(isGameOver(2, 9, 10)).toBe(true);
  });

  it("continues while lives and questions remain", () => {
    expect(isGameOver(1, 4, 10)).toBe(false);
  });
});
