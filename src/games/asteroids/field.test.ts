import { describe, expect, it } from "vitest";

import { MAX_TYPED_ANSWER_LENGTH } from "@/lib/config/answers";

import {
  advanceWave,
  asteroidProgress,
  isSubmittableNumber,
  isWaveOver,
  pickLane,
  removeAsteroid,
  sanitizeNumberInput,
  startWave,
  toggleSign,
} from "./field";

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

describe("advanceWave", () => {
  const rules = { total: 5, maxOnScreen: 3, spawnEveryMs: 1000 };

  it("sends the first asteroid in at once, in the centre lane", () => {
    const wave = advanceWave(startWave(), 0, rules);
    expect(wave.asteroids).toEqual([{ questionIndex: 0, lane: 0, spawnedAtMs: 0 }]);
    expect(wave.nextSpawnAtMs).toBe(1000);
  });

  it("waits spawnEveryMs before the next one, in another lane", () => {
    let wave = advanceWave(startWave(), 0, rules);
    wave = advanceWave(wave, 999, rules);
    expect(wave.asteroids).toHaveLength(1);
    wave = advanceWave(wave, 1, rules);
    expect(wave.asteroids.map((a) => a.lane)).toEqual([0, 1]);
  });

  it("never has more than maxOnScreen asteroids", () => {
    let wave = advanceWave(startWave(), 0, rules);
    for (let i = 0; i < 10; i += 1) wave = advanceWave(wave, 1000, rules);
    expect(wave.asteroids).toHaveLength(3);
    expect(new Set(wave.asteroids.map((a) => a.lane)).size).toBe(3);
  });

  it("refills an empty field at once and stops after the last question", () => {
    let wave = advanceWave(startWave(), 0, { ...rules, total: 2 });
    wave = removeAsteroid(wave, 0);
    wave = advanceWave(wave, 10, { ...rules, total: 2 });
    expect(wave.asteroids.map((a) => a.questionIndex)).toEqual([1]);
    wave = removeAsteroid(advanceWave(wave, 5000, { ...rules, total: 2 }), 1);
    expect(isWaveOver(wave, 2)).toBe(true);
  });

  it("does not move the clock backwards", () => {
    expect(advanceWave(startWave(), -50, rules).clockMs).toBe(0);
  });
});

describe("pickLane", () => {
  it("takes turns and skips lanes in use", () => {
    expect(pickLane(0, new Set())).toBe(0);
    expect(pickLane(1, new Set([1]))).toBe(2);
    expect(pickLane(2, new Set([0, 2]))).toBe(1);
  });
});
