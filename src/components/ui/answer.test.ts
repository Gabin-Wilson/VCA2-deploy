import { describe, expect, it } from "vitest";

import { answerClasses, answerState } from "./answer";

describe("answerState", () => {
  it("leaves every answer open while the question runs", () => {
    expect([0, 1, 2, 3].map((i) => answerState(i, {}))).toEqual(["idle", "idle", "idle", "idle"]);
  });

  it("keeps only the chosen answer while the server grades it, without guessing the right one", () => {
    const states = [0, 1, 2, 3].map((i) => answerState(i, { pendingChoice: 2 }));
    expect(states).toEqual(["dimmed", "dimmed", "pending", "dimmed"]);
    expect(states).not.toContain("correct");
  });

  it("marks the right answer and the wrong pick once revealed", () => {
    const phase = { revealed: { choice: 0, correctIndex: 1 } };
    expect([0, 1, 2, 3].map((i) => answerState(i, phase))).toEqual([
      "wrong",
      "correct",
      "dimmed",
      "dimmed",
    ]);
  });

  it("shows no wrong answer when the student was right", () => {
    const phase = { revealed: { choice: 3, correctIndex: 3 } };
    expect([0, 1, 2, 3].map((i) => answerState(i, phase))).toEqual([
      "dimmed",
      "dimmed",
      "dimmed",
      "correct",
    ]);
  });

  it("dims everything when the question closed without a verdict", () => {
    expect(answerState(1, { closed: true })).toBe("dimmed");
  });
});

describe("answerClasses", () => {
  it("turns the right answer solid green, whatever its position", () => {
    expect(answerClasses(1, "correct")).toContain("bg-success");
    expect(answerClasses(2, "correct")).toContain("bg-success");
    expect(answerClasses(2, "correct")).not.toContain("bg-answer-c");
  });

  it("turns the wrong pick solid red", () => {
    expect(answerClasses(0, "wrong")).toContain("bg-danger");
  });

  it("reuses the four colours past the fourth answer", () => {
    expect(answerClasses(4, "idle")).toContain("bg-answer-a");
  });
});
