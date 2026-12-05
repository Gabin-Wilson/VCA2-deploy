import { describe, expect, it } from "vitest";

import { generateRequestSchema } from "./api";

describe("generateRequestSchema", () => {
  it("defaults the answer format target to mixed", () => {
    expect(generateRequestSchema.parse({ count: 5 }).answerFormatTarget).toBe("mixed");
  });

  it("accepts each known target", () => {
    for (const answerFormatTarget of ["mixed", "number", "word"]) {
      expect(generateRequestSchema.parse({ count: 5, answerFormatTarget })).toMatchObject({
        answerFormatTarget,
      });
    }
  });

  it("rejects an unknown target", () => {
    expect(
      generateRequestSchema.safeParse({ count: 5, answerFormatTarget: "phrase" }).success,
    ).toBe(false);
  });
});
