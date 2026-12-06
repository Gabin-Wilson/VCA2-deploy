import { describe, expect, it } from "vitest";

import { parseThemePreference } from "./theme";

describe("parseThemePreference", () => {
  it("accepts the two fixed themes", () => {
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("dark")).toBe("dark");
  });

  it("falls back to system for null, system or an unknown value", () => {
    expect(parseThemePreference(null)).toBe("system");
    expect(parseThemePreference("system")).toBe("system");
    expect(parseThemePreference("blue")).toBe("system");
    expect(parseThemePreference("")).toBe("system");
  });
});
