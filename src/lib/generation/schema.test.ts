import { describe, expect, it } from "vitest";

import { modelOutputSchema, validateGeneratedQuestions } from "./schema";

const valid = {
  prompt: "  Quelle est la formule de l'eau ?  ",
  choices: ["H2O", "CO2", "O2", "NaCl"],
  correctIndex: 0,
  explanation: "L'eau est formée de deux atomes d'hydrogène et d'un d'oxygène.",
  difficulty: 1,
};

describe("modelOutputSchema", () => {
  it("accepts a well-formed output", () => {
    expect(modelOutputSchema.safeParse({ questions: [valid] }).success).toBe(true);
  });

  it("requires exactly four choices", () => {
    const output = { questions: [{ ...valid, choices: ["a", "b", "c"] }] };
    expect(modelOutputSchema.safeParse(output).success).toBe(false);
  });
});

describe("validateGeneratedQuestions", () => {
  it("keeps valid questions and trims their text", () => {
    const result = validateGeneratedQuestions([valid], 10);
    expect(result.rejected).toBe(0);
    expect(result.questions).toEqual([{ ...valid, prompt: "Quelle est la formule de l'eau ?" }]);
  });

  it.each([
    ["an empty prompt", { ...valid, prompt: "   " }],
    ["three choices", { ...valid, choices: ["a", "b", "c"] }],
    ["an empty choice", { ...valid, choices: ["a", "b", " ", "d"] }],
    ["repeated choices", { ...valid, choices: ["Paris", "paris ", "Lyon", "Nice"] }],
    ["an answer out of range", { ...valid, correctIndex: 4 }],
    ["a fractional answer", { ...valid, correctIndex: 1.5 }],
    ["an unknown difficulty", { ...valid, difficulty: 4 }],
    ["a missing field", { prompt: "Q ?", choices: ["a", "b", "c", "d"] }],
    ["a non-object", "question"],
  ])("drops %s", (_label, item) => {
    const result = validateGeneratedQuestions([item, valid], 10);
    expect(result.questions).toHaveLength(1);
    expect(result.rejected).toBe(1);
  });

  it("drops a prompt repeated with other case or spacing", () => {
    const duplicate = { ...valid, prompt: "quelle est  la formule de l'eau ?" };
    const result = validateGeneratedQuestions([valid, duplicate], 10);
    expect(result.questions).toHaveLength(1);
    expect(result.rejected).toBe(1);
  });

  it("keeps at most maxCount questions and counts the extra ones", () => {
    const items = [1, 2, 3].map((n) => ({ ...valid, prompt: `Question ${n} ?` }));
    const result = validateGeneratedQuestions(items, 2);
    expect(result.questions.map((question) => question.prompt)).toEqual([
      "Question 1 ?",
      "Question 2 ?",
    ]);
    expect(result.rejected).toBe(1);
  });
});
