import { describe, expect, it } from "vitest";

import { courseTitleSchema, disabledGamesSchema, questionInputSchema } from "./schemas";

const valid = {
  prompt: "Quelle est la capitale de la France ?",
  choices: ["Paris", "Lyon", "Marseille", "Lille"],
  correctIndex: 0,
  explanation: "Paris est la capitale depuis des siècles.",
  difficulty: 1,
};

describe("questionInputSchema", () => {
  it("accepts a valid question", () => {
    expect(questionInputSchema.safeParse(valid).success).toBe(true);
  });

  it("trims text and accepts an empty explanation", () => {
    const parsed = questionInputSchema.parse({ ...valid, prompt: "  Q ?  ", explanation: "" });
    expect(parsed.prompt).toBe("Q ?");
    expect(parsed.explanation).toBe("");
  });

  it("rejects a wrong number of choices", () => {
    expect(questionInputSchema.safeParse({ ...valid, choices: ["A", "B", "C"] }).success).toBe(
      false,
    );
    expect(
      questionInputSchema.safeParse({ ...valid, choices: ["A", "B", "C", "D", "E"] }).success,
    ).toBe(false);
  });

  it("rejects an empty choice", () => {
    expect(
      questionInputSchema.safeParse({ ...valid, choices: ["A", "  ", "C", "D"] }).success,
    ).toBe(false);
  });

  it("rejects a correctIndex out of range", () => {
    expect(questionInputSchema.safeParse({ ...valid, correctIndex: 4 }).success).toBe(false);
    expect(questionInputSchema.safeParse({ ...valid, correctIndex: -1 }).success).toBe(false);
    expect(questionInputSchema.safeParse({ ...valid, correctIndex: 1.5 }).success).toBe(false);
  });

  it("accepts the ends of the scale, 0 and 10", () => {
    expect(questionInputSchema.safeParse({ ...valid, difficulty: 0 }).success).toBe(true);
    expect(questionInputSchema.safeParse({ ...valid, difficulty: 10 }).success).toBe(true);
  });

  it("rejects an unknown difficulty", () => {
    expect(questionInputSchema.safeParse({ ...valid, difficulty: -1 }).success).toBe(false);
    expect(questionInputSchema.safeParse({ ...valid, difficulty: 11 }).success).toBe(false);
    expect(questionInputSchema.safeParse({ ...valid, difficulty: "" }).success).toBe(false);
  });

  it("defaults to no lesson and no choice explanations", () => {
    const parsed = questionInputSchema.parse(valid);
    expect(parsed.lessonId).toBeNull();
    expect(parsed.choiceExplanations).toEqual([]);
  });

  it("keeps a lesson id and four choice explanations, and drops all-blank ones", () => {
    const lessonId = "00000000-0000-4000-8000-000000000001";
    const parsed = questionInputSchema.parse({
      ...valid,
      lessonId,
      choiceExplanations: [" Oui. ", "Non.", "", "Non."],
    });
    expect(parsed.lessonId).toBe(lessonId);
    expect(parsed.choiceExplanations).toEqual(["Oui.", "Non.", "", "Non."]);
    expect(
      questionInputSchema.parse({ ...valid, choiceExplanations: [" ", "", "", ""] })
        .choiceExplanations,
    ).toEqual([]);
  });

  it("rejects a malformed lesson id or a wrong number of choice explanations", () => {
    expect(questionInputSchema.safeParse({ ...valid, lessonId: "abc" }).success).toBe(false);
    expect(questionInputSchema.safeParse({ ...valid, choiceExplanations: ["a"] }).success).toBe(
      false,
    );
  });

  it("rejects an empty or too long prompt", () => {
    expect(questionInputSchema.safeParse({ ...valid, prompt: "   " }).success).toBe(false);
    expect(questionInputSchema.safeParse({ ...valid, prompt: "x".repeat(501) }).success).toBe(
      false,
    );
  });
});

describe("courseTitleSchema", () => {
  it("trims and accepts a title", () => {
    expect(courseTitleSchema.parse("  Histoire  ")).toBe("Histoire");
  });

  it("rejects an empty or too long title", () => {
    expect(courseTitleSchema.safeParse("  ").success).toBe(false);
    expect(courseTitleSchema.safeParse("x".repeat(201)).success).toBe(false);
  });
});

describe("disabledGamesSchema", () => {
  it("accepts known game ids and removes duplicates", () => {
    expect(disabledGamesSchema.parse(["asteroids", "asteroids", "quiz-chrono"])).toEqual([
      "asteroids",
      "quiz-chrono",
    ]);
  });

  it("accepts an empty list", () => {
    expect(disabledGamesSchema.parse([])).toEqual([]);
  });

  it("rejects an unknown game id", () => {
    expect(disabledGamesSchema.safeParse(["tetris"]).success).toBe(false);
  });

  it("rejects a non-list", () => {
    expect(disabledGamesSchema.safeParse("asteroids").success).toBe(false);
  });
});
