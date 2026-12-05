import { describe, expect, it } from "vitest";

import {
  GAME_IDS,
  GAME_META,
  MIN_QUESTIONS_ARROW_WORDS,
  MIN_QUESTIONS_TYPED_GAME,
} from "@/lib/config/game";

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
  it("offers the choice games, in registry order, to a course with only phrase questions", () => {
    expect(availableGameIds({ ...NONE, phrase: 5 }, [])).toEqual(
      GAME_IDS.filter((id) => GAME_META[id].input === "choice"),
    );
  });

  it("offers every game to a course with enough number and word questions", () => {
    expect(
      availableGameIds(
        {
          ...NONE,
          number: MIN_QUESTIONS_TYPED_GAME,
          word: MIN_QUESTIONS_ARROW_WORDS,
        },
        [],
      ),
    ).toEqual([...GAME_IDS]);
  });

  it("offers Mots fléchés only with enough one-word questions", () => {
    expect(availableGameIds({ ...NONE, word: MIN_QUESTIONS_ARROW_WORDS }, [])).toContain(
      "arrow-words",
    );
    expect(
      availableGameIds({ ...NONE, word: MIN_QUESTIONS_ARROW_WORDS - 1, number: 20 }, []),
    ).not.toContain("arrow-words");
  });

  it("hides a typed game below its minimum of number questions", () => {
    expect(availableGameIds({ ...NONE, number: MIN_QUESTIONS_TYPED_GAME - 1 }, [])).not.toContain(
      "asteroids",
    );
  });

  it("offers nothing to a course without question", () => {
    expect(availableGameIds(NONE, [])).toEqual([]);
  });

  it("hides disabled games and ignores unknown ids", () => {
    expect(availableGameIds({ ...NONE, number: 3 }, ["survival", "unknown"])).toEqual([
      "quiz-chrono",
      "falling-answers",
      "asteroids",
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
