import { describe, expect, it } from "vitest";

import {
  buildCrossword,
  crosswordLetters,
  entryCells,
  type CrosswordCandidate,
  type CrosswordLayout,
} from "./crossword";

/** Small deterministic random generator, so each test lays out the same grid every time. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

const WORDS = [
  "photosynthèse",
  "chlorophylle",
  "racine",
  "feuille",
  "soleil",
  "oxygène",
  "eau",
  "sève",
  "stomate",
  "tige",
  "carbone",
  "glucose",
];
const CANDIDATES: CrosswordCandidate[] = WORDS.map((answer, i) => ({
  questionId: `q${i}`,
  answer,
}));
const ANSWERS = new Map(CANDIDATES.map((c) => [c.questionId, crosswordLetters(c.answer)!]));

/** Fills the grid with the answers; throws when two words disagree on a cell. */
function fill(layout: CrosswordLayout): Map<string, string> {
  const cells = new Map<string, string>();
  for (const entry of layout.entries) {
    const letters = ANSWERS.get(entry.questionId)!;
    expect(letters).toHaveLength(entry.length);
    entryCells(entry).forEach((key, k) => {
      const existing = cells.get(key);
      if (existing !== undefined && existing !== letters[k]) {
        throw new Error(`Clash on ${key}`);
      }
      cells.set(key, letters[k]);
    });
  }
  return cells;
}

/** Every run of two letters or more, read across then down, as `row,col,direction`. */
function runs(layout: CrosswordLayout, cells: Map<string, string>): string[] {
  const found: string[] = [];
  for (const [dr, dc, direction] of [
    [0, 1, "across"],
    [1, 0, "down"],
  ] as const) {
    for (let r = 0; r < layout.rows; r++) {
      for (let c = 0; c < layout.cols; c++) {
        const starts = cells.has(`${r},${c}`) && !cells.has(`${r - dr},${c - dc}`);
        if (!starts) continue;
        let length = 0;
        while (cells.has(`${r + dr * length},${c + dc * length}`)) length++;
        if (length >= 2) found.push(`${r},${c},${direction},${length}`);
      }
    }
  }
  return found.sort();
}

describe("crosswordLetters", () => {
  it("drops case and accents, one letter per cell", () => {
    expect(crosswordLetters("Sève")).toEqual(["s", "e", "v", "e"]);
  });

  it("refuses anything that is not a single word", () => {
    expect(crosswordLetters("eau douce")).toBeNull();
    expect(crosswordLetters("42")).toBeNull();
    expect(crosswordLetters("a")).toBeNull();
  });
});

describe("buildCrossword", () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    it(`lays out a valid grid (seed ${seed})`, () => {
      const layout = buildCrossword(CANDIDATES, { maxWords: 8, maxSize: 12, random: seeded(seed) });
      expect(layout.entries.length).toBeGreaterThanOrEqual(4);
      expect(layout.entries.length).toBeLessThanOrEqual(8);
      expect(layout.rows).toBeLessThanOrEqual(12);
      expect(layout.cols).toBeLessThanOrEqual(12);

      const cells = fill(layout);
      // The grid reads only the placed words: no word glued to another.
      expect(runs(layout, cells)).toEqual(
        layout.entries.map((e) => `${e.row},${e.col},${e.direction},${e.length}`).sort(),
      );
      for (const key of cells.keys()) {
        const [r, c] = key.split(",").map(Number);
        expect(r).toBeGreaterThanOrEqual(0);
        expect(c).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThan(layout.rows);
        expect(c).toBeLessThan(layout.cols);
      }
    });
  }

  it("numbers the start cells in reading order", () => {
    const layout = buildCrossword(CANDIDATES, { maxWords: 8, maxSize: 12, random: seeded(3) });
    const numbers = layout.entries.map((e) => e.number);
    expect(numbers[0]).toBe(1);
    numbers.forEach((n, i) => expect(n).toBeGreaterThanOrEqual(numbers[i - 1] ?? 1));
    for (let i = 1; i < layout.entries.length; i++) {
      const [a, b] = [layout.entries[i - 1], layout.entries[i]];
      expect(a.row < b.row || (a.row === b.row && a.col <= b.col)).toBe(true);
    }
  });

  it("never sends the letters", () => {
    const layout = buildCrossword(CANDIDATES, { maxWords: 8, maxSize: 12, random: seeded(1) });
    expect(JSON.stringify(layout)).not.toMatch(/photo|racine|soleil|chloro/);
  });

  it("skips repeated answers and non-words", () => {
    const layout = buildCrossword(
      [
        { questionId: "a", answer: "racine" },
        { questionId: "b", answer: "Racine" },
        { questionId: "c", answer: "deux mots" },
        { questionId: "d", answer: "carbone" },
      ],
      { maxWords: 8, maxSize: 12, random: seeded(1) },
    );
    expect(layout.entries.map((e) => e.questionId).sort()).toEqual(["a", "d"]);
  });

  it("returns an empty grid without candidates", () => {
    expect(buildCrossword([], { maxWords: 8, maxSize: 12 })).toEqual({
      rows: 0,
      cols: 0,
      entries: [],
    });
  });
});
