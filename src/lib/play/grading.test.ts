import { describe, expect, it } from "vitest";

import { ANSWER_TIME_LIMIT_MS, REVIEW_GAME_ID } from "@/lib/config/game";

import { DIFFICULTY_LEVELS } from "@/lib/config/generation";
import { computePoints } from "@/lib/game/points";

import {
  answerKindRefusal,
  CHOICE_RUN_GAMES,
  gradeAnswer,
  gradeTimeout,
  gradeTypedAnswer,
  rightAnswerPointsByDifficulty,
  typedGradingFormat,
} from "./grading";

const question = { correct_index: 1, difficulty: 5 };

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

describe("gradeTimeout", () => {
  it("is always wrong and worth nothing", () => {
    expect(gradeTimeout(ANSWER_TIME_LIMIT_MS)).toEqual({
      correct: false,
      points: 0,
      elapsedMs: ANSWER_TIME_LIMIT_MS,
    });
  });

  it("clamps the elapsed time like any answer", () => {
    expect(gradeTimeout(ANSWER_TIME_LIMIT_MS * 10).elapsedMs).toBe(ANSWER_TIME_LIMIT_MS);
  });
});

describe("gradeTypedAnswer", () => {
  const numbers = { correct_index: 1, difficulty: 5, choices: ["3", "3,5", "30", "4"] };
  const words = { correct_index: 2, difficulty: 1, choices: ["Chat", "Chien", "Éléphant", "Ours"] };

  it("accepts the right number and scores like a choice", () => {
    expect(gradeTypedAnswer(numbers, "number", "3,5", 0)).toEqual({
      correct: true,
      points: 300,
      elapsedMs: 0,
      matchedIndex: 1,
    });
  });

  it("reads a comma and a dot the same way", () => {
    expect(gradeTypedAnswer(numbers, "number", "3.5", 0).correct).toBe(true);
    expect(gradeTypedAnswer(numbers, "number", " 3.50 ", 0).correct).toBe(true);
  });

  it("refuses a wrong or unreadable number", () => {
    expect(gradeTypedAnswer(numbers, "number", "35", 0)).toMatchObject({
      correct: false,
      points: 0,
      matchedIndex: null,
    });
    expect(gradeTypedAnswer(numbers, "number", "abc", 0).correct).toBe(false);
  });

  it("ignores case and accents for a word", () => {
    expect(gradeTypedAnswer(words, "word", "  elephant ", 0)).toMatchObject({
      correct: true,
      matchedIndex: 2,
    });
    expect(gradeTypedAnswer(words, "word", "ÉLÉPHANT", 0).correct).toBe(true);
  });

  it("reports the distractor a wrong answer matches", () => {
    expect(gradeTypedAnswer(numbers, "number", "30", 0)).toMatchObject({
      correct: false,
      points: 0,
      matchedIndex: 2,
    });
    expect(gradeTypedAnswer(words, "word", "chien", 0)).toMatchObject({
      correct: false,
      matchedIndex: 1,
    });
  });

  it("clamps the elapsed time before scoring and storing it", () => {
    const late = gradeTypedAnswer(numbers, "number", "3,5", ANSWER_TIME_LIMIT_MS * 10);
    expect(late).toMatchObject({ points: 200, elapsedMs: ANSWER_TIME_LIMIT_MS });
    expect(gradeTypedAnswer(numbers, "number", "3,5", -50).elapsedMs).toBe(0);
  });
});

describe("answerKindRefusal", () => {
  it("accepts a timeout in every run, choice, typed or review", () => {
    for (const gameId of ["quiz-chrono", "asteroids", REVIEW_GAME_ID]) {
      expect(answerKindRefusal(gameId, "timeout", "phrase")).toBeNull();
    }
  });

  it("lets choice games take choices only", () => {
    expect(answerKindRefusal("quiz-chrono", "choice", "phrase")).toBeNull();
    expect(answerKindRefusal("survival", "typed", "number")).toMatch(/tapant/);
  });

  it("lets review runs take choices only", () => {
    expect(answerKindRefusal(REVIEW_GAME_ID, "choice", "phrase")).toBeNull();
    expect(answerKindRefusal(REVIEW_GAME_ID, "typed", "number")).not.toBeNull();
  });

  it("refuses an unknown game for typed answers", () => {
    expect(answerKindRefusal("chess", "typed", "number")).not.toBeNull();
    expect(answerKindRefusal("chess", "choice", "number")).toBeNull();
  });

  describe("with a typed game", () => {
    it("accepts a typed answer for a format the game plays", () => {
      expect(answerKindRefusal("asteroids", "typed", "number")).toBeNull();
      expect(answerKindRefusal("arrow-words", "typed", "word")).toBeNull();
      expect(answerKindRefusal("arrow-words", "typed", "number")).not.toBeNull();
    });

    it("refuses a choice, a phrase question or a format the game does not play", () => {
      expect(answerKindRefusal("asteroids", "choice", "number")).not.toBeNull();
      expect(answerKindRefusal("asteroids", "typed", "phrase")).not.toBeNull();
      expect(answerKindRefusal("asteroids", "typed", "word")).not.toBeNull();
    });
  });
});

describe("typedGradingFormat", () => {
  it("keeps number and word, refuses phrase", () => {
    expect(typedGradingFormat("number")).toBe("number");
    expect(typedGradingFormat("word")).toBe("word");
    expect(typedGradingFormat("phrase")).toBeNull();
  });
});

describe("CHOICE_RUN_GAMES", () => {
  it("lists the choice games and the review, not the typed games", () => {
    expect(CHOICE_RUN_GAMES).toEqual(
      expect.arrayContaining(["quiz-chrono", "survival", "falling-answers", REVIEW_GAME_ID]),
    );
    expect(CHOICE_RUN_GAMES).not.toContain("asteroids");
  });
});

describe("rightAnswerPointsByDifficulty", () => {
  it("gives what computePoints gives a right answer, for each difficulty", () => {
    expect(rightAnswerPointsByDifficulty(4000)).toEqual(
      DIFFICULTY_LEVELS.map((difficulty) =>
        computePoints({ correct: true, difficulty, elapsedMs: 4000 }),
      ),
    );
  });

  it("gives eleven values, the index being the level", () => {
    const points = rightAnswerPointsByDifficulty(0);
    expect(points).toHaveLength(11);
    expect(points[0]).toBe(150);
    expect(points[5]).toBe(300);
    expect(points[10]).toBe(450);
  });

  it("clamps the elapsed time like the other grades", () => {
    expect(rightAnswerPointsByDifficulty(ANSWER_TIME_LIMIT_MS * 10)).toEqual(
      rightAnswerPointsByDifficulty(ANSWER_TIME_LIMIT_MS),
    );
  });
});
