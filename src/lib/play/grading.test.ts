import { describe, expect, it } from "vitest";

import { ANSWER_TIME_LIMIT_MS } from "@/lib/config/game";

import { gradeAnswer } from "./grading";

const question = { correct_index: 1, difficulty: 2 };

describe("gradeAnswer", () => {
  it("gives points for the right choice", () => {
    expect(gradeAnswer(question, 1, 0)).toEqual({ correct: true, points: 300, elapsedMs: 0 });
  });

  it("gives nothing for a wrong choice", () => {
    expect(gradeAnswer(question, 0, 0)).toEqual({ correct: false, points: 0, elapsedMs: 0 });
  });

  it("clamps the elapsed time before scoring and storing it", () => {
    const late = gradeAnswer(question, 1, ANSWER_TIME_LIMIT_MS * 10);
    expect(late).toEqual({ correct: true, points: 200, elapsedMs: ANSWER_TIME_LIMIT_MS });
    expect(gradeAnswer(question, 1, -50).elapsedMs).toBe(0);
  });
});
