import { describe, expect, it } from "vitest";

import {
  detectAnswerFormat,
  matchesTypedAnswer,
  normalizeWord,
  parseNumberAnswer,
} from "./answer-format";

describe("detectAnswerFormat", () => {
  it("detects numbers: integers, negatives, comma, dot, trimmed", () => {
    expect(detectAnswerFormat(["42", "-3", "3,5", "3.5"])).toBe("number");
    expect(detectAnswerFormat([" 1 ", "2", "3", "4"])).toBe("number");
  });

  it("rejects non-bare numbers", () => {
    expect(detectAnswerFormat(["1e3", "2", "3", "4"])).toBe("phrase");
    expect(detectAnswerFormat(["12 km", "2", "3", "4"])).toBe("phrase");
    expect(detectAnswerFormat(["1,2,3", "2", "3", "4"])).toBe("phrase");
  });

  it("refuses a decimal part of exactly 3 digits (thousands separator)", () => {
    for (const choice of ["1,000", "1.000", "2,500"]) {
      expect(detectAnswerFormat([choice, "2", "3", "4"])).toBe("phrase");
    }
    expect(detectAnswerFormat(["1,000", "2,000", "3,000", "4,000"])).toBe("phrase");
    expect(detectAnswerFormat(["1.000", "2.000", "3.000", "4.000"])).toBe("phrase");
    expect(detectAnswerFormat(["3,14", "0.5", "12,75", "1,2345"])).toBe("number");
  });

  it("detects words, accents included", () => {
    expect(detectAnswerFormat(["Paris", "Lyon", "Nîmes", "Évry"])).toBe("word");
  });

  it("rejects words that are too short, too long, spaced, hyphenated or with a digit", () => {
    expect(detectAnswerFormat(["a", "Lyon", "Nîmes", "Évry"])).toBe("phrase");
    expect(detectAnswerFormat(["a".repeat(16), "Lyon", "Nîmes", "Évry"])).toBe("phrase");
    expect(detectAnswerFormat(["a".repeat(15), "bb", "cc", "dd"])).toBe("word");
    expect(detectAnswerFormat(["Le Mans", "Lyon", "Nîmes", "Évry"])).toBe("phrase");
    expect(detectAnswerFormat(["Aix-en", "Lyon", "Nîmes", "Évry"])).toBe("phrase");
    expect(detectAnswerFormat(["Lyon2", "Lyon", "Nîmes", "Évry"])).toBe("phrase");
  });

  it("falls back to phrase, also for mixed choices", () => {
    expect(detectAnswerFormat(["Une longue réponse", "Autre", "Encore", "Dernière"])).toBe(
      "phrase",
    );
    expect(detectAnswerFormat(["42", "Paris", "Lyon", "Nice"])).toBe("phrase");
    expect(detectAnswerFormat([])).toBe("phrase");
  });
});

describe("parseNumberAnswer", () => {
  it("parses integers, negatives and both decimal separators", () => {
    expect(parseNumberAnswer("42")).toBe(42);
    expect(parseNumberAnswer("-3")).toBe(-3);
    expect(parseNumberAnswer("3,5")).toBe(3.5);
    expect(parseNumberAnswer("3.5")).toBe(3.5);
    expect(parseNumberAnswer("  7  ")).toBe(7);
  });

  it("returns null for anything else", () => {
    const texts = ["1e3", "12 km", "1,2,3", "", "abc", "--1", "1,", ".5", "+4"];
    for (const text of [...texts, "1,000", "1.000", "2,500"]) {
      expect(parseNumberAnswer(text)).toBeNull();
    }
  });
});

describe("normalizeWord", () => {
  it("trims, strips accents and lowercases", () => {
    expect(normalizeWord("  Évry ")).toBe("evry");
  });
});

describe("matchesTypedAnswer", () => {
  it("compares numbers by value", () => {
    expect(matchesTypedAnswer("number", "3,5", "3.5")).toBe(true);
    expect(matchesTypedAnswer("number", " 42 ", "42")).toBe(true);
    expect(matchesTypedAnswer("number", "4", "42")).toBe(false);
    expect(matchesTypedAnswer("number", "abc", "42")).toBe(false);
  });

  it("compares words without case or accents", () => {
    expect(matchesTypedAnswer("word", " nimes ", "Nîmes")).toBe(true);
    expect(matchesTypedAnswer("word", "Lyon", "Nîmes")).toBe(false);
  });
});
