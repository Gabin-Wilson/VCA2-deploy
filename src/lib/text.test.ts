import { describe, expect, it } from "vitest";

import { trimTrailingChars } from "./text";

describe("trimTrailingChars", () => {
  it("strips a trailing run of slashes", () => {
    expect(trimTrailingChars("https://app.example/", "/")).toBe("https://app.example");
    expect(trimTrailingChars("https://app.example///", "/")).toBe("https://app.example");
  });

  it("keeps values without trailing chars and inner occurrences", () => {
    expect(trimTrailingChars("https://app.example", "/")).toBe("https://app.example");
    expect(trimTrailingChars("a/b/c", "/")).toBe("a/b/c");
  });

  it("handles edge cases", () => {
    expect(trimTrailingChars("", "/")).toBe("");
    expect(trimTrailingChars("///", "/")).toBe("");
    expect(trimTrailingChars("abc", "")).toBe("abc");
  });

  it("treats each character of the set individually", () => {
    expect(trimTrailingChars("name.-.-", ".-")).toBe("name");
    expect(trimTrailingChars("a.b-c", ".-")).toBe("a.b-c");
  });

  // Outputs of the previous `/\/+$/` and `/[.-]+$/` replacements, frozen.
  it("matches the previous regex behaviour", () => {
    const slashes: [string, string][] = [
      ["", ""],
      ["/", ""],
      ["a", "a"],
      ["a/", "a"],
      ["a//", "a"],
      ["/a/", "/a"],
      ["http://x//y//", "http://x//y"],
      ["x/ /", "x/ "],
      ["é//", "é"],
    ];
    for (const [input, expected] of slashes) {
      expect(trimTrailingChars(input, "/")).toBe(expected);
    }
    const dotsDashes: [string, string][] = [
      ["", ""],
      [".", ""],
      ["-", ""],
      ["a.", "a"],
      ["a.-", "a"],
      ["a-b.", "a-b"],
      [".a.", ".a"],
      ["a..b--", "a..b"],
      ["-.-.x.-", "-.-.x"],
    ];
    for (const [input, expected] of dotsDashes) {
      expect(trimTrailingChars(input, ".-")).toBe(expected);
    }
  });

  it("stays fast on long pathological input", () => {
    const value = `${"/".repeat(100_000)}x`;
    const start = performance.now();
    expect(trimTrailingChars(value, "/")).toBe(value);
    expect(trimTrailingChars(`${"-.".repeat(50_000)}x`, ".-")).toHaveLength(100_001);
    expect(trimTrailingChars("/".repeat(100_000), "/")).toBe("");
    expect(performance.now() - start).toBeLessThan(500);
  });
});
