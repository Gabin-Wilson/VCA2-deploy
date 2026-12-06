"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { AnswerFeedback } from "@/components/play/answer-feedback";
import { DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { normalizeText } from "@/lib/game/answer-format";
import type { GameProps } from "@/lib/game/contract";
import { crosswordLetters, entryCells, type CrosswordEntry } from "@/lib/game/crossword";
import type { AnswerResult, PublicQuestion } from "@/lib/game/types";

/** Monotonic clock in milliseconds, wrapped so event handlers read it outside render. */
function now(): number {
  return performance.now();
}

/** A word of the grid with its clue and its cells (`row,col` keys, in reading order). */
interface Word extends CrosswordEntry {
  question: PublicQuestion;
  cells: string[];
}

/** The server's verdict on a word; `gaveUp` when the student asked for the answer. */
interface Verdict {
  result: AnswerResult;
  typed: string;
  gaveUp: boolean;
}

/** The last letter of what was typed in a cell, lowercase and without accent, or "". */
function typedLetter(value: string): string {
  const letters = [...normalizeText(value)].filter((char) => /^\p{L}$/u.test(char));
  return letters.at(-1) ?? "";
}

/**
 * Mots fléchés: a grid laid out by the server from the one-word answers of the
 * course (ADR 0016). Each clue starts on a numbered cell with an arrow; the
 * student fills the word and validates it. The server grades it like any typed
 * answer: one try per word, then its letters are revealed (green when right,
 * red when wrong), which helps with the crossing words. "Je ne sais pas" reveals
 * a word as a miss. No timer: the course speed does not apply.
 */
export function ArrowWords({ questions, submitAnswer, onFinish, crossword }: GameProps) {
  const words = useMemo<Word[]>(() => {
    const byId = new Map(questions.map((question) => [question.id, question]));
    return (crossword?.entries ?? []).flatMap((entry) => {
      const question = byId.get(entry.questionId);
      return question ? [{ ...entry, question, cells: entryCells(entry) }] : [];
    });
  }, [crossword, questions]);
  // Words crossing each cell, by index in `words`.
  const wordsByCell = useMemo(() => {
    const map = new Map<string, number[]>();
    words.forEach((word, index) =>
      word.cells.forEach((key) => map.set(key, [...(map.get(key) ?? []), index])),
    );
    return map;
  }, [words]);

  const [letters, setLetters] = useState<Record<string, string>>({});
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({});
  const [active, setActive] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  // Word whose verdict is shown under the clue.
  const [shown, setShown] = useState<string | null>(null);
  const inputs = useRef(new Map<string, HTMLInputElement>());
  // When each word was first worked on: the answer time of its points.
  const startedAt = useRef(new Map<string, number>());

  const word = words[active];
  const answered = (index: number) => verdicts[words[index].questionId] !== undefined;

  useEffect(() => {
    if (word && !startedAt.current.has(word.questionId)) {
      startedAt.current.set(word.questionId, now());
    }
  }, [word]);

  // Cells of answered words keep the revealed letters and cannot change.
  const locked = useMemo(() => {
    const set = new Set<string>();
    for (const w of words) if (verdicts[w.questionId]) w.cells.forEach((key) => set.add(key));
    return set;
  }, [words, verdicts]);

  if (!crossword || words.length === 0 || !word) {
    return (
      <p role="alert">La grille n&apos;a pas pu être préparée. Reviens au cours et réessaie.</p>
    );
  }

  const done = words.every((w) => verdicts[w.questionId]);
  const found = words.filter((w) => verdicts[w.questionId]?.result.correct).length;
  const activeCells = new Set(verdicts[word.questionId] ? [] : word.cells);
  const filled = word.cells.every((key) => letters[key]);

  function focusCell(key: string) {
    setCursor(key);
    inputs.current.get(key)?.focus();
  }

  /** Makes a word the active one and puts the cursor on its first empty cell. */
  function activate(index: number, key?: string) {
    setActive(index);
    setError(null);
    const target = words[index];
    const cell =
      key ??
      target.cells.find((k) => !letters[k] && !locked.has(k)) ??
      target.cells.find((k) => !locked.has(k)) ??
      target.cells[0];
    focusCell(cell);
  }

  /** Next (or previous) cell of the active word the student can still type in. */
  function step(key: string, delta: 1 | -1): string | null {
    const cells = word.cells;
    for (let i = cells.indexOf(key) + delta; i >= 0 && i < cells.length; i += delta) {
      if (!locked.has(cells[i])) return cells[i];
    }
    return null;
  }

  function onCellFocus(key: string) {
    setCursor(key);
    if (word.cells.includes(key) && !answered(active)) return;
    // Another word: the first one through this cell that is still open.
    const candidates = wordsByCell.get(key) ?? [];
    const open = candidates.find((index) => !answered(index));
    if (open !== undefined) {
      setActive(open);
      setError(null);
    }
  }

  function onCellClick(key: string) {
    // A second tap on a crossing cell switches to the other direction.
    if (key !== cursor) return;
    const open = (wordsByCell.get(key) ?? []).filter((index) => !answered(index));
    const other = open.find((index) => index !== active);
    if (other !== undefined) setActive(other);
  }

  function onCellChange(key: string, value: string) {
    if (locked.has(key)) return;
    const letter = typedLetter(value);
    setLetters((current) => ({ ...current, [key]: letter }));
    if (letter && word.cells.includes(key)) {
      const next = step(key, 1);
      if (next) focusCell(next);
    }
  }

  function onCellKeyDown(event: KeyboardEvent<HTMLInputElement>, key: string) {
    if (event.key === "Enter") {
      event.preventDefault();
      void validate();
      return;
    }
    if (event.key === "Backspace" && (!letters[key] || locked.has(key))) {
      event.preventDefault();
      const previous = word.cells.includes(key) ? step(key, -1) : null;
      if (previous) {
        setLetters((current) => ({ ...current, [previous]: "" }));
        focusCell(previous);
      }
      return;
    }
    const moves: Record<string, [number, number]> = {
      ArrowRight: [0, 1],
      ArrowLeft: [0, -1],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const [row, col] = key.split(",").map(Number);
    const next = `${row + move[0]},${col + move[1]}`;
    if (!wordsByCell.has(next)) return;
    // Follow the arrow's direction when a word goes that way through the next cell.
    const direction = move[0] === 0 ? "across" : "down";
    const along = (wordsByCell.get(next) ?? []).find(
      (index) => words[index].direction === direction && !answered(index),
    );
    if (along !== undefined) setActive(along);
    focusCell(next);
  }

  async function send(gaveUp: boolean) {
    if (pending || answered(active)) return;
    const current = word;
    const typed = current.cells.map((key) => letters[key] ?? "").join("");
    if (!gaveUp && typed.length < current.length) return;
    const elapsedMs = Math.round(now() - (startedAt.current.get(current.questionId) ?? now()));
    setPending(true);
    setError(null);
    try {
      const result = await submitAnswer(
        gaveUp
          ? { questionId: current.questionId, elapsedMs, timedOut: true }
          : { questionId: current.questionId, elapsedMs, typed },
      );
      setScore(result.runPoints);
      setVerdicts((all) => ({ ...all, [current.questionId]: { result, typed, gaveUp } }));
      setShown(current.questionId);
      // The right answer is known now: its letters fill the word, crossings included.
      const right = crosswordLetters(current.question.choices[result.correctIndex] ?? "");
      if (right && right.length === current.length) {
        setLetters((all) => {
          const next = { ...all };
          current.cells.forEach((key, k) => (next[key] = right[k]));
          return next;
        });
      }
      // Move on to the next open word, without taking the focus (the verdict is read first).
      const nextOpen = words.findIndex(
        (w, index) => index !== active && !verdicts[w.questionId] && index > active,
      );
      const fallback = words.findIndex((w, index) => index !== active && !verdicts[w.questionId]);
      const target = nextOpen !== -1 ? nextOpen : fallback;
      if (target !== -1) setActive(target);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Réponse non envoyée.");
    } finally {
      setPending(false);
    }
  }

  function validate() {
    return send(false);
  }

  const shownWord = shown ? words.find((w) => w.questionId === shown) : undefined;
  const shownVerdict = shown ? verdicts[shown] : undefined;

  return (
    <section className="flex flex-col gap-5" aria-live="polite">
      <header className="flex items-center justify-between gap-3">
        <span className="font-medium">
          {`${found}/${words.length} ${words.length > 1 ? "mots trouvés" : "mot trouvé"}`}
        </span>
        <span className="font-display text-xl font-semibold tabular-nums text-primary">
          {score} pts
        </span>
      </header>

      {done ? null : (
        <div className="flex flex-col gap-3 rounded-md border-2 border-primary bg-primary-soft p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-display text-lg font-semibold text-primary-strong">
              {word.number}
              <DirectionArrow direction={word.direction} className="size-4" />
            </span>
            <span className="text-sm text-muted-foreground">
              {word.direction === "across" ? "Horizontal" : "Vertical"} · {word.length} lettres
            </span>
            <span className="ml-auto">
              <DifficultyBadge difficulty={word.question.difficulty} />
            </span>
          </div>
          <h2 className="text-lg font-bold leading-7 sm:text-xl">{word.question.prompt}</h2>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void validate()} disabled={!filled || pending}>
              {pending ? "Vérification…" : "Valider le mot"}
            </Button>
            <Button variant="ghost" onClick={() => void send(true)} disabled={pending}>
              Je ne sais pas
            </Button>
          </div>
          {error ? (
            <p role="alert" className="font-bold text-danger">
              {error}
            </p>
          ) : null}
        </div>
      )}

      {shownWord && shownVerdict ? (
        <div className="flex flex-col gap-3">
          {shownVerdict.result.correct ? (
            <p className="rounded-md bg-success-soft px-4 py-3 text-lg font-bold text-success">
              Bravo ! +{shownVerdict.result.points} pts
            </p>
          ) : (
            <p className="rounded-md bg-danger-soft px-4 py-3 text-lg font-bold text-danger">
              {shownVerdict.gaveUp ? "La réponse était" : "Raté, la réponse était"} «{" "}
              {shownWord.question.choices[shownVerdict.result.correctIndex]} ».
            </p>
          )}
          <AnswerFeedback result={shownVerdict.result} choice={0} choices={[shownVerdict.typed]} />
        </div>
      ) : null}

      {done ? (
        <Button size="lg" fullWidth onClick={() => onFinish({ points: score })}>
          Terminer
        </Button>
      ) : null}

      <div
        role="group"
        aria-label="Grille de mots fléchés"
        className="mx-auto grid w-full gap-0.5"
        style={{
          gridTemplateColumns: `repeat(${crossword.cols}, minmax(0, 1fr))`,
          maxWidth: `${crossword.cols * 4.5}rem`,
        }}
      >
        {Array.from({ length: crossword.rows * crossword.cols }, (_, i) => {
          const row = Math.floor(i / crossword.cols);
          const col = i % crossword.cols;
          const key = `${row},${col}`;
          const through = wordsByCell.get(key);
          if (!through) return <span key={key} aria-hidden="true" />;
          const starts = through.map((index) => words[index]).filter((w) => w.cells[0] === key);
          const results = through.map((index) => verdicts[words[index].questionId]?.result);
          const isCursor = cursor === key && !locked.has(key);
          const tone = results.some((r) => r?.correct)
            ? "border-success bg-success text-on-success"
            : results.some((r) => r && !r.correct)
              ? "border-danger bg-danger text-on-danger"
              : isCursor
                ? "border-primary-strong bg-card text-foreground outline-2 -outline-offset-[6px] outline-primary"
                : activeCells.has(key)
                  ? "border-primary bg-primary-soft text-foreground"
                  : "border-border-strong bg-card text-foreground";
          return (
            <div key={key} className={`relative aspect-square rounded-sm border-2 ${tone}`}>
              {starts.length > 0 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0.5 top-0 inline-flex items-center text-[0.6rem] font-bold leading-none sm:text-xs"
                >
                  {starts[0].number}
                  {starts.map((w) => (
                    <DirectionArrow
                      key={w.direction}
                      direction={w.direction}
                      className="size-2.5"
                    />
                  ))}
                </span>
              ) : null}
              <input
                ref={(node) => {
                  if (node) inputs.current.set(key, node);
                  else inputs.current.delete(key);
                }}
                value={(letters[key] ?? "").toUpperCase()}
                readOnly={locked.has(key)}
                onFocus={(event) => {
                  event.currentTarget.select();
                  onCellFocus(key);
                }}
                onClick={() => onCellClick(key)}
                onChange={(event) => onCellChange(key, event.target.value)}
                onKeyDown={(event) => onCellKeyDown(event, key)}
                aria-label={`Ligne ${row + 1}, colonne ${col + 1}`}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                enterKeyHint="done"
                className="size-full cursor-pointer bg-transparent text-center font-display text-base font-semibold uppercase caret-transparent outline-none sm:text-xl"
              />
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(["across", "down"] as const).map((direction) => (
          <section key={direction} className="flex flex-col gap-2">
            <h3 className="inline-flex items-center gap-1.5 font-bold">
              <DirectionArrow direction={direction} className="size-4" />
              {direction === "across" ? "Horizontal" : "Vertical"}
            </h3>
            <ul className="flex flex-col gap-1.5">
              {words.map((w, index) =>
                w.direction === direction ? (
                  <li key={w.questionId}>
                    <ClueButton
                      word={w}
                      verdict={verdicts[w.questionId]}
                      active={index === active && !done}
                      onSelect={() => activate(index)}
                    />
                  </li>
                ) : null,
              )}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

/** A clue of the list: number, prompt and, once answered, a tick or a cross. */
function ClueButton({
  word,
  verdict,
  active,
  onSelect,
}: {
  word: Word;
  verdict: Verdict | undefined;
  active: boolean;
  onSelect: () => void;
}) {
  const tone = verdict
    ? verdict.result.correct
      ? "border-success-soft bg-success-soft"
      : "border-danger-soft bg-danger-soft"
    : active
      ? "border-primary bg-primary-soft"
      : "border-border bg-card hover:border-border-strong";
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={verdict !== undefined}
      aria-current={active || undefined}
      className={`flex w-full items-start gap-2 rounded-md border-2 px-3 py-2 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default ${tone}`}
    >
      <span className="font-display font-semibold tabular-nums">{word.number}.</span>
      <span className="flex-1 leading-6">{word.question.prompt}</span>
      {verdict ? (
        <span
          className={`font-bold ${verdict.result.correct ? "text-success" : "text-danger"}`}
          aria-label={verdict.result.correct ? "Trouvé" : "Raté"}
        >
          {verdict.result.correct ? "✓" : "✗"}
        </span>
      ) : (
        <span className="text-sm text-muted-foreground">{word.length} l.</span>
      )}
    </button>
  );
}

/** Arrow of a clue: right for a horizontal word, down for a vertical one. */
function DirectionArrow({
  direction,
  className,
}: {
  direction: CrosswordEntry["direction"];
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === "across" ? "M5 12h14m-6-6 6 6-6 6" : "M12 5v14m-6-6 6 6 6-6"} />
    </svg>
  );
}
