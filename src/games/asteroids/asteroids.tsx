"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";

import { AnswerFeedback } from "@/components/play/answer-feedback";
import { Button, buttonClasses } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ASTEROID_FALL_DURATION_MS, ASTEROID_TICK_MS } from "@/lib/config/game";
import type { GameProps } from "@/lib/game/contract";
import type { AnswerResult } from "@/lib/game/types";

import { asteroidProgress, isSubmittableNumber, sanitizeNumberInput, toggleSign } from "./field";

/** Monotonic clock in milliseconds, wrapped so event handlers read it outside render. */
function now(): number {
  return performance.now();
}

type Phase =
  | { kind: "falling" }
  | { kind: "submitting" }
  | { kind: "revealed"; typed: string; result: AnswerResult; timedOut?: boolean }
  | { kind: "missed" }
  | { kind: "error"; message: string };

/**
 * Astéroïdes: an asteroid carrying the question falls toward the base and the
 * student types the number to destroy it. The answer is graded by the server;
 * the game only learns the right one from the verdict. An asteroid that lands
 * first is a miss: nothing is sent (the server refuses empty answers) and the
 * question scores nothing, as in the other games.
 */
export function Asteroids({ questions, submitAnswer, onFinish }: GameProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: "falling" });
  const [progress, setProgress] = useState(0);
  const [score, setScore] = useState(0);
  const [text, setText] = useState("");
  const startRef = useRef(0);

  const question = questions[index];
  const falling = phase.kind === "falling";

  useEffect(() => {
    if (!falling) return;
    startRef.current = now();
    const timer = setInterval(() => {
      const next = asteroidProgress(now() - startRef.current, ASTEROID_FALL_DURATION_MS);
      setProgress(next);
      if (next >= 1) setPhase({ kind: "missed" });
    }, ASTEROID_TICK_MS);
    return () => clearInterval(timer);
  }, [falling, index]);

  // When the asteroid lands, the timeout is sent like an answer: the server records the miss
  // and reveals the right answer and its explanation (ADR 0013).
  useEffect(() => {
    if (phase.kind !== "missed" || !question) return;
    let cancelled = false;
    submitAnswer({
      questionId: question.id,
      elapsedMs: ASTEROID_FALL_DURATION_MS,
      timedOut: true,
    }).then(
      (result) => {
        if (cancelled) return;
        setScore(result.runPoints);
        setPhase({ kind: "revealed", typed: "", result, timedOut: true });
      },
      () => {
        // Not revealed (network, run over): the "touched your base" screen stays, with its button.
      },
    );
    return () => {
      cancelled = true;
    };
  }, [phase.kind, question, submitAnswer]);

  if (!question) return null;

  async function fire(event: FormEvent) {
    event.preventDefault();
    if (!falling || !isSubmittableNumber(text)) return;
    const elapsedMs = Math.round(now() - startRef.current);
    setPhase({ kind: "submitting" });
    try {
      const result = await submitAnswer({
        questionId: question.id,
        elapsedMs,
        typed: text.trim(),
      });
      setScore(result.runPoints);
      setPhase({ kind: "revealed", typed: text.trim(), result });
    } catch (error) {
      setPhase({
        kind: "error",
        message: error instanceof Error ? error.message : "Réponse non envoyée.",
      });
    }
  }

  function next() {
    if (index + 1 >= questions.length) {
      onFinish({ points: score });
      return;
    }
    setIndex(index + 1);
    setText("");
    setProgress(0);
    setPhase({ kind: "falling" });
  }

  const revealed = phase.kind === "revealed" ? phase : null;
  const destroyed = revealed?.result.correct === true;
  const crashed = phase.kind === "missed" || (revealed !== null && !revealed.result.correct);
  // The laser shows the shot: while the server grades it, and on a hit.
  const laser = phase.kind === "submitting" || destroyed;
  const isLast = index + 1 >= questions.length;
  const nextLabel = isLast ? "Terminer" : "Question suivante";

  const remainingMs = (1 - progress) * ASTEROID_FALL_DURATION_MS;
  const cssVars = { "--asteroid-tick-ms": `${ASTEROID_TICK_MS}ms` } as CSSProperties;

  return (
    <section className="flex flex-col gap-5" style={cssVars} aria-live="polite">
      <header className="flex items-center justify-between gap-3">
        <span className="font-medium">
          Question {index + 1}/{questions.length}
        </span>
        <DifficultyBadge difficulty={question.difficulty} />
        <span className="font-display text-xl font-semibold tabular-nums text-primary">
          {score} pts
        </span>
      </header>

      <div
        role="progressbar"
        aria-label="Temps restant"
        aria-valuemin={0}
        aria-valuemax={ASTEROID_FALL_DURATION_MS}
        aria-valuenow={Math.round(remainingMs)}
        className="h-3 w-full overflow-hidden bg-primary-soft"
      >
        <div
          className="h-full bg-primary transition-[width] ease-linear"
          style={{
            width: `${(remainingMs / ASTEROID_FALL_DURATION_MS) * 100}%`,
            transitionDuration: "var(--asteroid-tick-ms)",
          }}
        />
      </div>

      {/* Space is always dark, whatever the site theme: the subtree uses the dark tokens. */}
      <div
        key={`area-${index}`}
        data-theme="dark"
        className="asteroid-field relative h-[45dvh] min-h-80 overflow-hidden rounded-md bg-background text-foreground"
        style={{ "--asteroid-progress": progress } as CSSProperties}
      >
        <Stars />
        {laser ? (
          <div
            aria-hidden="true"
            className="asteroid-laser absolute left-1/2 w-1.5 -translate-x-1/2 bg-accent"
          />
        ) : null}
        <div
          className={`asteroid absolute left-1/2 flex w-[min(30rem,calc(100%-2rem))] -translate-x-1/2 items-center justify-center gap-3 rounded-[2rem] border-2 px-6 py-4 text-center text-lg font-bold leading-tight ${
            destroyed
              ? "border-success bg-success text-on-success"
              : crashed
                ? "border-danger bg-danger text-on-danger"
                : "border-border-strong bg-muted"
          }`}
        >
          {/* Craters: decoration of the rock, hidden once the verdict colours it. */}
          {destroyed || crashed ? null : (
            <>
              <span
                aria-hidden="true"
                className="absolute left-4 top-3 size-3 rounded-full bg-border"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-3 right-6 size-4 rounded-full bg-border"
              />
              <span
                aria-hidden="true"
                className="absolute right-12 top-2 size-2 rounded-full bg-border"
              />
            </>
          )}
          <span className="relative">{question.prompt}</span>
        </div>
        <Base />
      </div>

      <form onSubmit={(event) => void fire(event)} className="flex gap-2">
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setText(toggleSign(text))}
          disabled={!falling}
          aria-label="Changer le signe"
          className={`${buttonClasses({ variant: "secondary", size: "lg" })} shrink-0 px-4`}
        >
          ±
        </button>
        <Input
          key={index}
          value={text}
          onChange={(event) => setText(sanitizeNumberInput(event.target.value))}
          inputMode="decimal"
          enterKeyHint="send"
          autoComplete="off"
          autoFocus
          disabled={!falling}
          aria-label="Ta réponse (un nombre)"
          placeholder="Ta réponse"
          className="min-h-14 text-xl"
        />
        <Button type="submit" size="lg" disabled={!falling || !isSubmittableNumber(text)}>
          Tirer
        </Button>
      </form>

      {revealed ? (
        <div className="flex flex-col gap-3">
          <p
            className={`rounded-md px-4 py-3 text-lg font-bold ${revealed.result.correct ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}
          >
            {revealed.result.correct
              ? `Détruit ! +${revealed.result.points} pts`
              : `${revealed.timedOut ? "L'astéroïde a touché ta base ! " : "Raté, "}la réponse était ${question.choices[revealed.result.correctIndex]}`}
          </p>
          <AnswerFeedback result={revealed.result} choice={0} choices={[revealed.typed]} />
          <Button size="lg" fullWidth onClick={next}>
            {nextLabel}
          </Button>
        </div>
      ) : null}

      {phase.kind === "missed" ? (
        <div className="flex flex-col gap-3">
          <p className="rounded-md bg-warning-soft px-4 py-3 text-lg font-bold text-warning">
            L&apos;astéroïde a touché ta base !
          </p>
          <Button size="lg" fullWidth onClick={next}>
            {nextLabel}
          </Button>
        </div>
      ) : null}

      {phase.kind === "error" ? (
        <div className="flex flex-col gap-3">
          <p
            role="alert"
            className="rounded-md bg-danger-soft px-4 py-3 text-lg font-bold text-danger"
          >
            {phase.message}
          </p>
          <Button size="lg" fullWidth onClick={next}>
            {nextLabel}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

/** Star positions (left %, top %, size class), fixed so the sky does not move between renders. */
const STARS = [
  [6, 12, "size-1"],
  [14, 40, "size-0.5"],
  [22, 8, "size-0.5"],
  [31, 28, "size-1"],
  [39, 62, "size-0.5"],
  [47, 14, "size-0.5"],
  [55, 46, "size-1"],
  [63, 6, "size-0.5"],
  [71, 34, "size-0.5"],
  [79, 18, "size-1"],
  [87, 52, "size-0.5"],
  [94, 10, "size-0.5"],
  [10, 70, "size-0.5"],
  [26, 82, "size-0.5"],
  [68, 74, "size-0.5"],
  [90, 78, "size-1"],
] as const;

/** Starry background of the play area. Purely decorative. */
function Stars() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {STARS.map(([left, top, size]) => (
        <span
          key={`${left}-${top}`}
          className={`absolute rounded-full bg-foreground opacity-60 ${size}`}
          style={{ left: `${left}%`, top: `${top}%` }}
        />
      ))}
    </div>
  );
}

/** The student's base: a planet edge with its cannon, at the bottom of the play area. */
function Base() {
  return (
    <div
      role="img"
      aria-label="Ta base"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
    >
      <div className="absolute left-1/2 top-0 h-24 w-[160%] -translate-x-1/2 rounded-[50%] bg-primary" />
      <div className="absolute -top-4 left-1/2 h-6 w-4 -translate-x-1/2 rounded-t-sm bg-primary-strong" />
    </div>
  );
}
