import { describe, expect, it } from "vitest";

import { MAX_TYPED_ANSWER_LENGTH } from "@/lib/config/answers";

import { asteroidProgress, isSubmittableNumber, sanitizeNumberInput, toggleSign } from "./field";

describe("asteroidProgress", () => {
  it("goes from 0 to 1 over the fall", () => {
    expect(asteroidProgress(0, 1000)).toBe(0);
    expect(asteroidProgress(250, 1000)).toBe(0.25);
    expect(asteroidProgress(1000, 1000)).toBe(1);
  });

  it("clamps before the start and after the end", () => {
    expect(asteroidProgress(-50, 1000)).toBe(0);
    expect(asteroidProgress(5000, 1000)).toBe(1);
  });

  it("treats a non-positive duration as already landed", () => {
    expect(asteroidProgress(0, 0)).toBe(1);
  });
});

describe("sanitizeNumberInput", () => {
  it("drops letters and symbols", () => {
    expect(sanitizeNumberInput("1a2b3 €")).toBe("123");
  });

  it("keeps one minus, only at the start", () => {
    expect(sanitizeNumberInput("-12")).toBe("-12");
    expect(sanitizeNumberInput("1-2")).toBe("12");
    expect(sanitizeNumberInput("--5")).toBe("-5");
  });

  it("keeps the first decimal separator only, after a digit", () => {
    expect(sanitizeNumberInput("3,14")).toBe("3,14");
    expect(sanitizeNumberInput("3.1.4")).toBe("3.14");
    expect(sanitizeNumberInput("3,1.4")).toBe("3,14");
    expect(sanitizeNumberInput(",5")).toBe("5");
    expect(sanitizeNumberInput("-.5")).toBe("-5");
  });

  it("cuts the text to the API limit", () => {
    expect(sanitizeNumberInput("1".repeat(MAX_TYPED_ANSWER_LENGTH + 10))).toHaveLength(
      MAX_TYPED_ANSWER_LENGTH,
    );
  });
});

describe("isSubmittableNumber", () => {
  it("accepts integers, negatives and both separators", () => {
    for (const ok of ["0", "42", "-7", "3,14", "3.14", "-0,5"]) {
      expect(isSubmittableNumber(ok)).toBe(true);
    }
  });

  it("refuses incomplete or malformed text", () => {
    for (const bad of ["", "-", "3,", "3.", ",5", "1e5", "1 2", "--1", "abc", "1,000", "1.000"]) {
      expect(isSubmittableNumber(bad)).toBe(false);
    }
  });

  it("refuses text longer than the API limit", () => {
    expect(isSubmittableNumber("1".repeat(MAX_TYPED_ANSWER_LENGTH + 1))).toBe(false);
  });
});

describe("toggleSign", () => {
  it("adds and removes the leading minus", () => {
    expect(toggleSign("12")).toBe("-12");
    expect(toggleSign("-12")).toBe("12");
    expect(toggleSign("")).toBe("-");
    expect(toggleSign("-")).toBe("");
  });

  it("keeps the text within the API limit", () => {
    const full = "1".repeat(MAX_TYPED_ANSWER_LENGTH);
    expect(toggleSign(full)).toHaveLength(MAX_TYPED_ANSWER_LENGTH);
  });

  it("leaves a full-length text without minus unchanged", () => {
    const full = "1234567890".repeat(MAX_TYPED_ANSWER_LENGTH).slice(0, MAX_TYPED_ANSWER_LENGTH);
    expect(toggleSign(full)).toBe(full);
    expect(toggleSign(`-${full.slice(1)}`)).toBe(full.slice(1));
  });
});
