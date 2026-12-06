import { describe, expect, it } from "vitest";

import { difficultyBand, difficultyListSchema, levelRange, levelsBetween } from "./difficulties";

describe("difficultyBand", () => {
  it("cuts the bands between 3 and 4, and between 6 and 7", () => {
    expect(difficultyBand(0).key).toBe("easy");
    expect(difficultyBand(3).key).toBe("easy");
    expect(difficultyBand(4).key).toBe("medium");
    expect(difficultyBand(6).key).toBe("medium");
    expect(difficultyBand(7).key).toBe("hard");
    expect(difficultyBand(10).key).toBe("hard");
  });
});

describe("levelsBetween", () => {
  it("lists every level from min to max, both included", () => {
    expect(levelsBetween(2, 5)).toEqual([2, 3, 4, 5]);
    expect(levelsBetween(7, 7)).toEqual([7]);
  });

  it("is empty when min is above max", () => {
    expect(levelsBetween(5, 2)).toEqual([]);
  });
});

describe("levelRange", () => {
  it("reads the lowest and highest level", () => {
    expect(levelRange([4, 2, 3])).toEqual({ min: 2, max: 4 });
  });

  it("reads an empty choice as the whole scale", () => {
    expect(levelRange([])).toEqual({ min: 0, max: 10 });
  });
});

describe("difficultyListSchema", () => {
  it("accepts levels 0 and 10 and normalises the list", () => {
    expect(difficultyListSchema.parse([10, 0, 10])).toEqual([0, 10]);
  });

  it("refuses an empty list and levels off the scale", () => {
    expect(difficultyListSchema.safeParse([]).success).toBe(false);
    expect(difficultyListSchema.safeParse([-1]).success).toBe(false);
    expect(difficultyListSchema.safeParse([11]).success).toBe(false);
  });
});
