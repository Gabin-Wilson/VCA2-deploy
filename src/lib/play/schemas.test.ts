import { describe, expect, it } from "vitest";

import { MAX_TYPED_ANSWER_LENGTH } from "@/lib/config/answers";
import { NICKNAME_MAX_LENGTH } from "@/lib/config/play";

import {
  answerRequestSchema,
  attemptRequestSchema,
  joinRequestSchema,
  startRunRequestSchema,
} from "./schemas";

const UUID = "3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f";

describe("joinRequestSchema", () => {
  it("normalises the share code and the nickname", () => {
    const parsed = joinRequestSchema.parse({
      shareCode: "  abcd2345 ",
      nickname: "  Jean   Paul ",
    });
    expect(parsed).toEqual({ shareCode: "ABCD2345", nickname: "Jean Paul" });
  });

  it("rejects an empty or blank nickname", () => {
    expect(joinRequestSchema.safeParse({ shareCode: "ABCD2345", nickname: "" }).success).toBe(
      false,
    );
    expect(joinRequestSchema.safeParse({ shareCode: "ABCD2345", nickname: "   " }).success).toBe(
      false,
    );
  });

  it("accepts the longest nickname and rejects one more character", () => {
    const ok = "a".repeat(NICKNAME_MAX_LENGTH);
    expect(joinRequestSchema.safeParse({ shareCode: "ABCD2345", nickname: ok }).success).toBe(true);
    expect(joinRequestSchema.safeParse({ shareCode: "ABCD2345", nickname: ok + "a" }).success).toBe(
      false,
    );
  });

  it("counts characters, not UTF-16 units", () => {
    const emojis = "😀".repeat(NICKNAME_MAX_LENGTH);
    expect(joinRequestSchema.safeParse({ shareCode: "ABCD2345", nickname: emojis }).success).toBe(
      true,
    );
  });

  it("rejects control characters", () => {
    for (const nickname of ["a\u0000b", "a\nb", "a\tb", "a\u001bb"]) {
      expect(joinRequestSchema.safeParse({ shareCode: "ABCD2345", nickname }).success).toBe(false);
    }
  });

  it("rejects invisible format characters (zero-width, bidi overrides)", () => {
    for (const nickname of ["a\u200Bb", "a\u200Fb", "\u202Eabc", "a\u2066b", "\uFEFFa"]) {
      expect(joinRequestSchema.safeParse({ shareCode: "ABCD2345", nickname }).success).toBe(false);
    }
  });

  it("rejects a missing or oversized share code", () => {
    expect(joinRequestSchema.safeParse({ nickname: "Léa" }).success).toBe(false);
    expect(joinRequestSchema.safeParse({ shareCode: "  ", nickname: "Léa" }).success).toBe(false);
    expect(
      joinRequestSchema.safeParse({ shareCode: "A".repeat(40), nickname: "Léa" }).success,
    ).toBe(false);
  });

  it("gives a French message for the nickname", () => {
    const result = joinRequestSchema.safeParse({ shareCode: "ABCD2345", nickname: " " });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toMatch(/pseudo/i);
  });
});

describe("startRunRequestSchema", () => {
  const valid = { playerId: UUID, playerToken: "token", gameId: "quiz-chrono" };

  it("accepts a valid request", () => {
    expect(startRunRequestSchema.parse(valid)).toEqual(valid);
  });

  it("rejects an unknown game, a bad id or an empty token", () => {
    expect(startRunRequestSchema.safeParse({ ...valid, gameId: "chess" }).success).toBe(false);
    expect(startRunRequestSchema.safeParse({ ...valid, playerId: "abc" }).success).toBe(false);
    expect(startRunRequestSchema.safeParse({ ...valid, playerToken: "" }).success).toBe(false);
  });

  it("normalises the chosen levels and refuses an empty or unknown one", () => {
    expect(startRunRequestSchema.parse({ ...valid, difficulties: [7, 0, 7] })).toEqual({
      ...valid,
      difficulties: [0, 7],
    });
    expect(startRunRequestSchema.safeParse({ ...valid, difficulties: [] }).success).toBe(false);
    expect(startRunRequestSchema.safeParse({ ...valid, difficulties: [11] }).success).toBe(false);
  });
});

describe("answerRequestSchema", () => {
  const valid = {
    runId: UUID,
    playerId: UUID,
    playerToken: "token",
    questionId: UUID,
    choiceIndex: 2,
    elapsedMs: 1200,
  };

  it("accepts a valid request", () => {
    expect(answerRequestSchema.parse(valid)).toEqual(valid);
  });

  it("rejects out-of-range choices and negative or fractional times", () => {
    expect(answerRequestSchema.safeParse({ ...valid, choiceIndex: 4 }).success).toBe(false);
    expect(answerRequestSchema.safeParse({ ...valid, choiceIndex: -1 }).success).toBe(false);
    expect(answerRequestSchema.safeParse({ ...valid, elapsedMs: -1 }).success).toBe(false);
    expect(answerRequestSchema.safeParse({ ...valid, elapsedMs: 1.5 }).success).toBe(false);
  });

  it("requires uuids for run and question", () => {
    expect(answerRequestSchema.safeParse({ ...valid, runId: "x" }).success).toBe(false);
    expect(answerRequestSchema.safeParse({ ...valid, questionId: "x" }).success).toBe(false);
  });

  describe("typed answers", () => {
    const { choiceIndex: _choice, ...base } = valid;
    void _choice;

    it("accepts a typed answer and trims it", () => {
      expect(answerRequestSchema.parse({ ...base, typed: "  3,5 " })).toEqual({
        ...base,
        typed: "3,5",
      });
    });

    it("rejects both fields, neither, or a blank text", () => {
      expect(answerRequestSchema.safeParse({ ...valid, typed: "3" }).success).toBe(false);
      expect(answerRequestSchema.safeParse(base).success).toBe(false);
      expect(answerRequestSchema.safeParse({ ...base, typed: "   " }).success).toBe(false);
    });

    it("accepts the longest text and rejects one more character", () => {
      const ok = "a".repeat(MAX_TYPED_ANSWER_LENGTH);
      expect(answerRequestSchema.safeParse({ ...base, typed: ok }).success).toBe(true);
      expect(answerRequestSchema.safeParse({ ...base, typed: ok + "a" }).success).toBe(false);
    });
  });

  describe("timed-out answers", () => {
    const { choiceIndex: _choice, ...base } = valid;
    void _choice;

    it("accepts a timeout with neither a choice nor a text", () => {
      expect(answerRequestSchema.parse({ ...base, timedOut: true })).toEqual({
        ...base,
        timedOut: true,
      });
    });

    it("rejects a timeout mixed with a choice or a text, or set to false", () => {
      expect(answerRequestSchema.safeParse({ ...valid, timedOut: true }).success).toBe(false);
      expect(answerRequestSchema.safeParse({ ...base, typed: "3", timedOut: true }).success).toBe(
        false,
      );
      expect(answerRequestSchema.safeParse({ ...base, timedOut: false }).success).toBe(false);
    });
  });
});

describe("attemptRequestSchema", () => {
  const valid = {
    runId: UUID,
    playerId: UUID,
    playerToken: "token",
    questionId: UUID,
    elapsedMs: 1200,
    typed: "lune",
  };

  it("accepts a typed attempt", () => {
    expect(attemptRequestSchema.parse(valid)).toEqual(valid);
  });

  it("refuses a choice, a timeout or an empty word", () => {
    expect(attemptRequestSchema.safeParse({ ...valid, choiceIndex: 0 }).success).toBe(false);
    expect(attemptRequestSchema.safeParse({ ...valid, timedOut: true }).success).toBe(false);
    expect(attemptRequestSchema.safeParse({ ...valid, typed: "  " }).success).toBe(false);
  });
});
