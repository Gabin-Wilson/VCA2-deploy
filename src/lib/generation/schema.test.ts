import { describe, expect, it } from "vitest";

import {
  modelOutputSchema,
  readGeneratedOverview,
  validateGeneratedLessons,
  validateGeneratedQuestions,
} from "./schema";

const valid = {
  prompt: "  Quelle est la formule de l'eau ?  ",
  choices: ["H2O", "CO2", "O2", "NaCl"],
  correctIndex: 0,
  explanation: "L'eau est formée de deux atomes d'hydrogène et d'un d'oxygène.",
  difficulty: 1,
};

const modelQuestion = {
  ...valid,
  choiceExplanations: ["Juste.", "Faux.", "Faux.", "Faux."],
  lessonKey: "N1",
};

const lesson = {
  key: "N1",
  title: " La molécule d'eau ",
  summary: "Deux hydrogènes, un oxygène.",
  keyPoints: ["H2O", "", " Molécule polaire "],
  example: "",
  pitfall: "Ne pas confondre avec H2O2.",
};

describe("modelOutputSchema", () => {
  it("accepts a well-formed output", () => {
    const output = { overview: "", lessons: [lesson], questions: [modelQuestion] };
    expect(modelOutputSchema.safeParse(output).success).toBe(true);
  });

  it("requires exactly four choices", () => {
    const output = {
      overview: "",
      lessons: [],
      questions: [{ ...modelQuestion, choices: ["a", "b", "c"] }],
    };
    expect(modelOutputSchema.safeParse(output).success).toBe(false);
  });
});

describe("validateGeneratedQuestions", () => {
  it("keeps valid questions and trims their text", () => {
    const result = validateGeneratedQuestions([valid], 10);
    expect(result.rejected).toBe(0);
    expect(result.questions).toEqual([
      {
        ...valid,
        prompt: "Quelle est la formule de l'eau ?",
        choiceExplanations: [],
        lessonKey: null,
      },
    ]);
  });

  it("drops a question the course already has, whatever its case or accents", () => {
    const result = validateGeneratedQuestions([valid], 10, ["QUELLE est la formule de l'eau ?"]);
    expect(result.questions).toEqual([]);
    expect(result.rejected).toBe(1);
  });

  it("keeps the lesson key and the choice explanations when well formed", () => {
    const [question] = validateGeneratedQuestions([modelQuestion], 10).questions;
    expect(question.lessonKey).toBe("N1");
    expect(question.choiceExplanations).toEqual(modelQuestion.choiceExplanations);
  });

  it("drops malformed choice explanations but keeps the question", () => {
    const result = validateGeneratedQuestions(
      [{ ...modelQuestion, choiceExplanations: ["a"], lessonKey: "  " }],
      10,
    );
    expect(result.rejected).toBe(0);
    expect(result.questions[0]).toMatchObject({ choiceExplanations: [], lessonKey: null });
  });

  it.each([
    ["an empty prompt", { ...valid, prompt: "   " }],
    ["three choices", { ...valid, choices: ["a", "b", "c"] }],
    ["an empty choice", { ...valid, choices: ["a", "b", " ", "d"] }],
    ["repeated choices", { ...valid, choices: ["Paris", "paris ", "Lyon", "Nice"] }],
    ["an answer out of range", { ...valid, correctIndex: 4 }],
    ["a fractional answer", { ...valid, correctIndex: 1.5 }],
    ["an unknown difficulty", { ...valid, difficulty: 11 }],
    ["a negative difficulty", { ...valid, difficulty: -1 }],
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

describe("validateGeneratedLessons", () => {
  const options = { reservedKeys: ["E1"], reservedTitles: ["Les ions"], maxCount: 5 };

  it("trims text and drops empty key points", () => {
    const result = validateGeneratedLessons([lesson], options);
    expect(result.lessons).toEqual([
      { ...lesson, title: "La molécule d'eau", keyPoints: ["H2O", "Molécule polaire"] },
    ]);
  });

  it.each([
    ["a reserved key", { ...lesson, key: "E1" }],
    ["a repeated key", { ...lesson, title: "Autre" }],
    ["a title already in the course", { ...lesson, key: "N2", title: "les  IONS" }],
    ["an empty summary", { ...lesson, key: "N2", title: "Autre", summary: " " }],
    ["a non-object", "notion"],
  ])("drops %s", (_label, item) => {
    const result = validateGeneratedLessons([lesson, item], options);
    expect(result.lessons).toHaveLength(1);
    expect(result.rejected).toBe(1);
  });

  it("keeps at most maxCount lessons", () => {
    const items = [1, 2, 3].map((n) => ({ ...lesson, key: `N${n}`, title: `Notion ${n}` }));
    const result = validateGeneratedLessons(items, { ...options, maxCount: 2 });
    expect(result.lessons).toHaveLength(2);
    expect(result.rejected).toBe(1);
  });
});

describe("readGeneratedOverview", () => {
  it("trims text and ignores anything else", () => {
    expect(readGeneratedOverview("  Synthèse  ")).toBe("Synthèse");
    expect(readGeneratedOverview(42)).toBe("");
    expect(readGeneratedOverview(undefined)).toBe("");
  });
});
