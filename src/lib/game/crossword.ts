import { normalizeText } from "./answer-format";

/** Direction of a word in the grid: left to right, or top to bottom. */
export type CrosswordDirection = "across" | "down";

/** One word of the grid, without its letters. */
export interface CrosswordEntry {
  questionId: string;
  /** Clue number shown in the start cell; two words starting on the same cell share it. */
  number: number;
  /** Start cell, 0-based from the top-left corner. */
  row: number;
  col: number;
  direction: CrosswordDirection;
  /** Number of letters. */
  length: number;
}

/**
 * Grid of a "Mots fléchés" run, as sent to the browser: the size and where
 * each word goes, never the letters (the answers stay on the server until
 * the student answers, see `docs/architecture.md`).
 */
export interface CrosswordLayout {
  rows: number;
  cols: number;
  /** In clue order: by start cell, top to bottom then left to right, across first. */
  entries: CrosswordEntry[];
}

/** A word the grid may use: the question and its right answer. */
export interface CrosswordCandidate {
  questionId: string;
  answer: string;
}

/** Limits of a grid. */
export interface CrosswordOptions {
  /** Most words in the grid. */
  maxWords: number;
  /** Largest number of rows or columns. */
  maxSize: number;
  /** Source of randomness, so tests can fix the layout. */
  random?: () => number;
}

/**
 * Letters of an answer as they go in the grid: lowercase, without accents,
 * one cell per letter. `null` when the answer is not a single word.
 */
export function crosswordLetters(answer: string): string[] | null {
  const letters = [...normalizeText(answer)];
  return letters.length >= 2 && letters.every((letter) => /^\p{L}$/u.test(letter)) ? letters : null;
}

interface Placed {
  questionId: string;
  letters: string[];
  row: number;
  col: number;
  direction: CrosswordDirection;
}

const STEP: Record<CrosswordDirection, [number, number]> = { across: [0, 1], down: [1, 0] };

/** Grid being built: letters by cell and the directions already using each cell. */
class Board {
  private readonly letters = new Map<string, string>();
  private readonly uses = new Map<string, Set<CrosswordDirection>>();
  minRow = 0;
  maxRow = 0;
  minCol = 0;
  maxCol = 0;
  readonly placed: Placed[] = [];

  letterAt(row: number, col: number): string | undefined {
    return this.letters.get(`${row},${col}`);
  }

  /**
   * Crossings of a word placed there, or -1 when it does not fit: a letter
   * clashes, it runs along another word, touches a word side by side, or the
   * grid would grow past `maxSize`.
   */
  crossings(word: Omit<Placed, "questionId">, maxSize: number): number {
    const [dr, dc] = STEP[word.direction];
    const n = word.letters.length;
    // Nothing right before or after the word, so it does not merge with another one.
    if (this.letterAt(word.row - dr, word.col - dc) !== undefined) return -1;
    if (this.letterAt(word.row + dr * n, word.col + dc * n) !== undefined) return -1;
    let crossings = 0;
    for (let k = 0; k < n; k++) {
      const row = word.row + dr * k;
      const col = word.col + dc * k;
      const existing = this.letterAt(row, col);
      if (existing !== undefined) {
        if (existing !== word.letters[k]) return -1;
        if (this.uses.get(`${row},${col}`)?.has(word.direction)) return -1;
        crossings++;
      } else if (
        // A new cell must not touch another word on its sides.
        this.letterAt(row + dc, col + dr) !== undefined ||
        this.letterAt(row - dc, col - dr) !== undefined
      ) {
        return -1;
      }
    }
    const rows =
      Math.max(this.maxRow, word.row + dr * (n - 1)) - Math.min(this.minRow, word.row) + 1;
    const cols =
      Math.max(this.maxCol, word.col + dc * (n - 1)) - Math.min(this.minCol, word.col) + 1;
    return rows > maxSize || cols > maxSize ? -1 : crossings;
  }

  /** Area of the grid once the word is placed: smaller grids read better on a phone. */
  areaWith(word: Omit<Placed, "questionId">): number {
    const [dr, dc] = STEP[word.direction];
    const n = word.letters.length;
    const rows =
      Math.max(this.maxRow, word.row + dr * (n - 1)) - Math.min(this.minRow, word.row) + 1;
    const cols =
      Math.max(this.maxCol, word.col + dc * (n - 1)) - Math.min(this.minCol, word.col) + 1;
    return rows * cols;
  }

  place(word: Placed): void {
    const [dr, dc] = STEP[word.direction];
    word.letters.forEach((letter, k) => {
      const key = `${word.row + dr * k},${word.col + dc * k}`;
      this.letters.set(key, letter);
      const uses = this.uses.get(key) ?? new Set<CrosswordDirection>();
      uses.add(word.direction);
      this.uses.set(key, uses);
    });
    const end = word.letters.length - 1;
    if (this.placed.length === 0) {
      this.minRow = this.maxRow = word.row;
      this.minCol = this.maxCol = word.col;
    }
    this.minRow = Math.min(this.minRow, word.row);
    this.minCol = Math.min(this.minCol, word.col);
    this.maxRow = Math.max(this.maxRow, word.row + dr * end);
    this.maxCol = Math.max(this.maxCol, word.col + dc * end);
    this.placed.push(word);
  }
}

/** Best way to add a word crossing the grid, or `null` when it cannot cross anything. */
function bestPlacement(
  board: Board,
  questionId: string,
  letters: string[],
  maxSize: number,
): Placed | null {
  let best: Placed | null = null;
  let bestScore = -Infinity;
  for (const other of board.placed) {
    const direction: CrosswordDirection = other.direction === "across" ? "down" : "across";
    const [odr, odc] = STEP[other.direction];
    const [dr, dc] = STEP[direction];
    for (let j = 0; j < other.letters.length; j++) {
      for (let i = 0; i < letters.length; i++) {
        if (letters[i] !== other.letters[j]) continue;
        const word: Placed = {
          questionId,
          letters,
          direction,
          row: other.row + odr * j - dr * i,
          col: other.col + odc * j - dc * i,
        };
        const crossings = board.crossings(word, maxSize);
        if (crossings < 1) continue;
        // More crossings first (each one helps the student), then a smaller grid.
        const score = crossings * 1000 - board.areaWith(word);
        if (score > bestScore) {
          best = word;
          bestScore = score;
        }
      }
    }
  }
  return best;
}

/**
 * Lays out a crossword from the right answers of single-word questions. The
 * first word is a long one, then each other word is added where it crosses the
 * grid best; a word that crosses nothing is left out. The order of the
 * candidates is shuffled, so two runs of a course get different grids.
 *
 * @returns The layout, without any letter.
 */
export function buildCrossword(
  candidates: readonly CrosswordCandidate[],
  { maxWords, maxSize, random = Math.random }: CrosswordOptions,
): CrosswordLayout {
  const seen = new Set<string>();
  const words: { questionId: string; letters: string[] }[] = [];
  for (const candidate of candidates) {
    const letters = crosswordLetters(candidate.answer);
    const key = letters?.join("");
    // Two questions with the same answer would make the same word twice.
    if (!letters || !key || seen.has(key) || letters.length > maxSize) continue;
    seen.add(key);
    words.push({ questionId: candidate.questionId, letters });
  }
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [words[i], words[j]] = [words[j], words[i]];
  }

  const board = new Board();
  if (words.length > 0) {
    // A long word among the first few gives the others room to cross.
    const firstIndex = words
      .slice(0, 4)
      .reduce(
        (best, word, index) => (word.letters.length > words[best].letters.length ? index : best),
        0,
      );
    const [first] = words.splice(firstIndex, 1);
    board.place({ ...first, row: 0, col: 0, direction: "across" });
  }
  // Two passes: a word that crossed nothing at first may cross a word added after it.
  for (let pass = 0; pass < 2 && board.placed.length < maxWords; pass++) {
    for (let i = 0; i < words.length && board.placed.length < maxWords;) {
      const placement = bestPlacement(board, words[i].questionId, words[i].letters, maxSize);
      if (placement) {
        board.place(placement);
        words.splice(i, 1);
      } else {
        i++;
      }
    }
  }

  const sorted = [...board.placed].sort(
    (a, b) =>
      a.row - b.row ||
      a.col - b.col ||
      (a.direction === b.direction ? 0 : a.direction === "across" ? -1 : 1),
  );
  const numbers = new Map<string, number>();
  const entries = sorted.map((word) => {
    const row = word.row - board.minRow;
    const col = word.col - board.minCol;
    const key = `${row},${col}`;
    if (!numbers.has(key)) numbers.set(key, numbers.size + 1);
    return {
      questionId: word.questionId,
      number: numbers.get(key)!,
      row,
      col,
      direction: word.direction,
      length: word.letters.length,
    };
  });
  return {
    rows: board.placed.length === 0 ? 0 : board.maxRow - board.minRow + 1,
    cols: board.placed.length === 0 ? 0 : board.maxCol - board.minCol + 1,
    entries,
  };
}

/** Cells of a word, in reading order, as `row,col` keys. */
export function entryCells(
  entry: Pick<CrosswordEntry, "row" | "col" | "direction" | "length">,
): string[] {
  const [dr, dc] = STEP[entry.direction];
  return Array.from(
    { length: entry.length },
    (_, k) => `${entry.row + dr * k},${entry.col + dc * k}`,
  );
}
