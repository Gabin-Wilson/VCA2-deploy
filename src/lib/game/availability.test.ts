import { describe, expect, it } from "vitest";

import { GAME_IDS } from "@/lib/config/game";

import { availableGameIds, compatibleQuestionCount, countByFormat } from "./availability";

const NONE = { number: 0, word: 0, phrase: 0 };

describe("countByFormat", () => {
  it("counts each format and keeps absent ones at zero", () => {
    expect(
      countByFormat([
        { answerFormat: "word" },
        { answerFormat: "word" },
        { answerFormat: "phrase" },
      ]),
    ).toEqual({ number: 0, word: 2, phrase: 1 });
  });
});

describe("availableGameIds", () => {
  it("offers every game, in registry order, to a course with only phrase questions", () => {
    expect(availableGameIds({ ...NONE, phrase: 5 }, [])).toEqual([...GAME_IDS]);
  });

  it("offers nothing to a course without question", () => {
    expect(availableGameIds(NONE, [])).toEqual([]);
  });

  it("hides disabled games and ignores unknown ids", () => {
    expect(availableGameIds({ ...NONE, number: 3 }, ["survival", "unknown"])).toEqual([
      "quiz-chrono",
      "falling-answers",
    ]);
  });
});

describe("compatibleQuestionCount", () => {
  it("sums the questions of every format a game plays", () => {
    expect(compatibleQuestionCount("quiz-chrono", { number: 2, word: 3, phrase: 4 })).toBe(9);
  });

  it("is zero for a course without questions", () => {
    expect(compatibleQuestionCount("survival", NONE)).toBe(0);
  });
});
