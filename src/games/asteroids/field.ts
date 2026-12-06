import { MAX_TYPED_ANSWER_LENGTH } from "@/lib/config/answers";
import { parseNumberAnswer } from "@/lib/game/answer-format";

/**
 * Share of the fall already done, from 0 (top) to 1 (base reached). Clamped,
 * so a late timer tick or a negative elapsed time never leaves the play area.
 */
export function asteroidProgress(elapsedMs: number, fallDurationMs: number): number {
  if (fallDurationMs <= 0) return 1;
  return Math.min(1, Math.max(0, elapsedMs / fallDurationMs));
}

/**
 * Cleans what the student types in the answer field: keeps digits, at most
 * one leading minus and the first decimal separator (comma or dot), and cuts
 * the text to `MAX_TYPED_ANSWER_LENGTH`.
 */
export function sanitizeNumberInput(raw: string): string {
  let out = "";
  let hasSeparator = false;
  for (const char of raw) {
    if (/\d/.test(char)) out += char;
    else if (char === "-" && out === "") out = "-";
    else if ((char === "," || char === ".") && !hasSeparator && /\d$/.test(out)) {
      out += char;
      hasSeparator = true;
    }
  }
  return out.slice(0, MAX_TYPED_ANSWER_LENGTH);
}

/**
 * Whether the text is a complete number the server accepts (same rule as
 * `parseNumberAnswer`), which enables the fire button.
 */
export function isSubmittableNumber(text: string): boolean {
  return text.trim().length <= MAX_TYPED_ANSWER_LENGTH && parseNumberAnswer(text) !== null;
}

/**
 * Flips the leading minus of the text, for keypads that have no minus key.
 * Text already at the length limit is returned unchanged when it has no minus,
 * so the toggle never drops its last digit.
 */
export function toggleSign(text: string): string {
  if (!text.startsWith("-") && text.length >= MAX_TYPED_ANSWER_LENGTH) return text;
  return sanitizeNumberInput(text.startsWith("-") ? text.slice(1) : `-${text}`);
}

/** Horizontal position (% of the field width) of each lane: centre first, then the sides. */
export const ASTEROID_LANES = [50, 18, 82] as const;

/** An asteroid in the field: the question it carries, its lane and when it came in. */
export interface WaveAsteroid {
  /** Index of its question in the run. */
  questionIndex: number;
  /** Index in `ASTEROID_LANES`. */
  lane: number;
  /** Game clock when it entered, in milliseconds. */
  spawnedAtMs: number;
}

/**
 * The asteroids of a run. The clock only counts playing time, so a paused
 * game (verdict on screen) neither moves the asteroids nor counts against the
 * student. Asteroids are kept in arrival order: they all fall at the same
 * speed, so the first one is also the lowest, the one the cannon aims at.
 */
export interface Wave {
  clockMs: number;
  asteroids: WaveAsteroid[];
  /** Index of the next question to send in. */
  nextQuestion: number;
  /** Clock time from which the next asteroid may come in. */
  nextSpawnAtMs: number;
}

/** Limits of a wave. */
export interface WaveRules {
  /** Questions in the run. */
  total: number;
  maxOnScreen: number;
  /** Playing time between two arrivals, in milliseconds. */
  spawnEveryMs: number;
}

/** An empty wave, before the first asteroid. */
export function startWave(): Wave {
  return { clockMs: 0, asteroids: [], nextQuestion: 0, nextSpawnAtMs: 0 };
}

/**
 * Lane for the n-th asteroid: lanes take turns, skipping those still in use,
 * so two asteroids on screen never overlap.
 */
export function pickLane(n: number, used: ReadonlySet<number>): number {
  for (let k = 0; k < ASTEROID_LANES.length; k += 1) {
    const lane = (n + k) % ASTEROID_LANES.length;
    if (!used.has(lane)) return lane;
  }
  return n % ASTEROID_LANES.length;
}

/**
 * Moves the clock on by `deltaMs` and sends in the next asteroid when it is
 * due: at once when the field is empty, otherwise every `spawnEveryMs`, never
 * more than `maxOnScreen` at a time and never past the last question.
 */
export function advanceWave(wave: Wave, deltaMs: number, rules: WaveRules): Wave {
  const clockMs = wave.clockMs + Math.max(0, deltaMs);
  const waiting = wave.asteroids.length > 0 && clockMs < wave.nextSpawnAtMs;
  const full = wave.asteroids.length >= Math.min(rules.maxOnScreen, ASTEROID_LANES.length);
  if (wave.nextQuestion >= rules.total || full || waiting) return { ...wave, clockMs };
  const used = new Set(wave.asteroids.map((asteroid) => asteroid.lane));
  return {
    clockMs,
    asteroids: [
      ...wave.asteroids,
      {
        questionIndex: wave.nextQuestion,
        lane: pickLane(wave.nextQuestion, used),
        spawnedAtMs: clockMs,
      },
    ],
    nextQuestion: wave.nextQuestion + 1,
    nextSpawnAtMs: clockMs + rules.spawnEveryMs,
  };
}

/** The wave without the asteroid of this question (destroyed or landed). */
export function removeAsteroid(wave: Wave, questionIndex: number): Wave {
  return {
    ...wave,
    asteroids: wave.asteroids.filter((asteroid) => asteroid.questionIndex !== questionIndex),
  };
}

/** Whether every question has come down and none is left in the field. */
export function isWaveOver(wave: Wave, total: number): boolean {
  return wave.nextQuestion >= total && wave.asteroids.length === 0;
}
