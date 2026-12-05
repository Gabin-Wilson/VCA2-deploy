import { describe, expect, it } from "vitest";

import { lessonInputSchema, splitKeyPoints } from "./schemas";

describe("splitKeyPoints", () => {
  it("keeps one point per non-empty line and drops typed bullets", () => {
    expect(splitKeyPoints("- Un\n\n• Deux \r\n  * Trois\n   ")).toEqual(["Un", "Deux", "Trois"]);
  });
});

describe("lessonInputSchema", () => {
  const valid = {
    title: " Notion ",
    summary: "Résumé",
    keyPoints: ["A"],
    example: "",
    pitfall: "",
  };

  it("trims and accepts a lesson", () => {
    expect(lessonInputSchema.parse(valid).title).toBe("Notion");
  });

  it("requires a title and a summary", () => {
    expect(lessonInputSchema.safeParse({ ...valid, title: " " }).success).toBe(false);
    expect(lessonInputSchema.safeParse({ ...valid, summary: "" }).success).toBe(false);
  });

  it("caps the number of key points", () => {
    const keyPoints = Array.from({ length: 9 }, (_, i) => `Point ${i}`);
    expect(lessonInputSchema.safeParse({ ...valid, keyPoints }).success).toBe(false);
  });
});
