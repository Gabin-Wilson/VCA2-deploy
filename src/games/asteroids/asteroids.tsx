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
  | { kind: "revealed"; typed: string; result: AnswerResult }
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

      <div
        key={`area-${index}`}
        className="relative h-[45dvh] overflow-hidden rounded-md border border-border bg-muted"
      >
        <div
          className={`asteroid absolute left-3 right-3 flex items-center justify-center rounded-md border-2 px-4 py-2 text-center text-lg font-bold leading-tight ${
            destroyed
              ? "border-success bg-success-soft"
              : crashed
                ? "border-danger bg-danger-soft"
                : "border-border-strong bg-card"
          }`}
          style={{ "--asteroid-progress": progress } as CSSProperties}
        >
          {question.prompt}
        </div>
        <div
          className="absolute inset-x-0 bottom-0 h-2 bg-primary"
          role="img"
          aria-label="Ta base"
        />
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
              : `Raté, la réponse était ${question.choices[revealed.result.correctIndex]}`}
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
