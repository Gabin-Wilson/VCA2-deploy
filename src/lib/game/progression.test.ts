import { describe, expect, it } from "vitest";

import { CHOICES_PER_QUESTION } from "@/lib/config/generation";
import { GAME_META, QUESTIONS_PER_RUN } from "@/lib/config/game";

import { MOCK_QUESTIONS } from "./mock-questions";
import { orderByDifficulty, questionsForGame, toPublicQuestion } from "./progression";
import { answerSubmissionSchema } from "./types";

/** Deterministic generator cycling through fixed values. */
function sequence(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

describe("orderByDifficulty", () => {
  it("sorts by ascending difficulty", () => {
    const ordered = orderByDifficulty(MOCK_QUESTIONS, sequence([0.1, 0.9, 0.5]));
    const levels = ordered.map((q) => q.difficulty);
    expect(levels).toEqual([...levels].sort());
    expect(ordered).toHaveLength(MOCK_QUESTIONS.length);
  });

  it("does not mutate the input", () => {
    const input = [...MOCK_QUESTIONS].reverse();
    const snapshot = [...input];
    orderByDifficulty(input, sequence([0.3]));
    expect(input).toEqual(snapshot);
  });

  it("shuffles within a level with the injected random", () => {
    const a = orderByDifficulty(MOCK_QUESTIONS, () => 0);
    const b = orderByDifficulty(MOCK_QUESTIONS, () => 0.999);
    expect(a.map((q) => q.id)).not.toEqual(b.map((q) => q.id));
    expect(
      a
        .filter((q) => q.difficulty === 1)
        .map((q) => q.id)
        .sort(),
    ).toEqual(
      b
        .filter((q) => q.difficulty === 1)
        .map((q) => q.id)
        .sort(),
    );
  });
});

describe("toPublicQuestion", () => {
  it("drops the answer and the explanation", () => {
    const publicQuestion = toPublicQuestion(MOCK_QUESTIONS[0]);
    expect(Object.keys(publicQuestion).sort()).toEqual([
      "answerFormat",
      "choices",
      "difficulty",
      "id",
      "prompt",
    ]);
    expect(publicQuestion).not.toHaveProperty("correctIndex");
    expect(publicQuestion).not.toHaveProperty("explanation");
  });
});

describe("questionsForGame", () => {
  it("keeps every question for survival", () => {
    expect(questionsForGame("survival", MOCK_QUESTIONS)).toHaveLength(MOCK_QUESTIONS.length);
  });

  it("keeps the easiest QUESTIONS_PER_RUN for the other games", () => {
    for (const id of ["quiz-chrono", "falling-answers"] as const) {
      const run = questionsForGame(id, MOCK_QUESTIONS, sequence([0.2, 0.7]));
      expect(run).toHaveLength(QUESTIONS_PER_RUN);
      expect(run.map((q) => q.difficulty)).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 3, 3]);
    }
  });
});

describe("questionsForGame format filter", () => {
  it("drops the questions whose format the game does not accept", () => {
    const meta = GAME_META.survival;
    const original = meta.answerFormats;
    try {
      (meta as { answerFormats: readonly string[] }).answerFormats = ["number"];
      const run = questionsForGame("survival", MOCK_QUESTIONS);
      expect(run.length).toBeGreaterThan(0);
      expect(run.every((q) => q.answerFormat === "number")).toBe(true);
      expect(run.length).toBe(MOCK_QUESTIONS.filter((q) => q.answerFormat === "number").length);
    } finally {
      (meta as { answerFormats: readonly string[] }).answerFormats = original;
    }
  });
});

describe("MOCK_QUESTIONS", () => {
  it("has well-formed questions, four per difficulty", () => {
    expect(MOCK_QUESTIONS).toHaveLength(12);
    for (const q of MOCK_QUESTIONS) {
      expect(q.choices).toHaveLength(CHOICES_PER_QUESTION);
      expect(Number.isInteger(q.correctIndex)).toBe(true);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.choices.length);
    }
    for (const d of [1, 2, 3]) {
      expect(MOCK_QUESTIONS.filter((q) => q.difficulty === d)).toHaveLength(4);
    }
  });
});

describe("answerSubmissionSchema", () => {
  it("accepts a valid answer and rejects out-of-range values", () => {
    const ok = { questionId: "q", choiceIndex: 3, elapsedMs: 0 };
    expect(answerSubmissionSchema.safeParse(ok).success).toBe(true);
    expect(answerSubmissionSchema.safeParse({ ...ok, choiceIndex: 4 }).success).toBe(false);
    expect(answerSubmissionSchema.safeParse({ ...ok, elapsedMs: -1 }).success).toBe(false);
    expect(answerSubmissionSchema.safeParse({ ...ok, choiceIndex: 1.5 }).success).toBe(false);
  });

  it("accepts a typed answer and rejects both fields, neither or too long a text", () => {
    const base = { questionId: "q", elapsedMs: 0 };
    expect(answerSubmissionSchema.safeParse({ ...base, typed: " 12 " }).data).toEqual({
      ...base,
      typed: "12",
    });
    expect(answerSubmissionSchema.safeParse({ ...base, typed: "1", choiceIndex: 0 }).success).toBe(
      false,
    );
    expect(answerSubmissionSchema.safeParse(base).success).toBe(false);
    expect(answerSubmissionSchema.safeParse({ ...base, typed: "a".repeat(41) }).success).toBe(
      false,
    );
  });
});
