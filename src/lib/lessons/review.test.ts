import { describe, expect, it } from "vitest";

import { collectLessonsToReview } from "./review";
import type { Lesson } from "./types";

function lesson(id: string): Lesson {
  return {
    id,
    title: `Notion ${id}`,
    summary: "",
    keyPoints: [],
    example: "",
    pitfall: "",
    position: 0,
  };
}

describe("collectLessonsToReview", () => {
  it("keeps the lessons of wrong answers, once each, in order", () => {
    const a = lesson("a");
    const b = lesson("b");
    const result = collectLessonsToReview([
      { correct: false, lesson: b },
      { correct: true, lesson: a },
      { correct: false, lesson: null },
      { correct: false, lesson: a },
      { correct: false, lesson: b },
    ]);
    expect(result.map((item) => item.id)).toEqual(["b", "a"]);
  });

  it("returns nothing after a perfect run", () => {
    expect(collectLessonsToReview([{ correct: true, lesson: lesson("a") }])).toEqual([]);
  });
});
