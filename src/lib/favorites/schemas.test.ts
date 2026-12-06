import { describe, expect, it } from "vitest";

import { favoriteToggleSchema } from "./schemas";

describe("favoriteToggleSchema", () => {
  it("normalises the share code", () => {
    expect(favoriteToggleSchema.parse({ shareCode: "  ab12cd ", favorite: true })).toEqual({
      shareCode: "AB12CD",
      favorite: true,
    });
  });

  it("refuses an empty code", () => {
    expect(favoriteToggleSchema.safeParse({ shareCode: "   ", favorite: true }).success).toBe(
      false,
    );
  });

  it("requires a boolean favorite", () => {
    expect(favoriteToggleSchema.safeParse({ shareCode: "AB12CD", favorite: "yes" }).success).toBe(
      false,
    );
    expect(favoriteToggleSchema.safeParse({ shareCode: "AB12CD" }).success).toBe(false);
  });
});
