"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";

import { LessonSheet } from "@/components/lessons/lesson-sheet";
import { Button } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ASTEROID_FALL_DURATION_MS, ASTEROID_TICK_MS } from "@/lib/config/game";
import type { GameProps } from "@/lib/game/contract";
import type { AnswerResult } from "@/lib/game/types";

import { asteroidProgress, isSubmittableNumber, sanitizeNumberInput } from "./field";

/** Monotonic clock in milliseconds, wrapped so event handlers read it outside render. */
function now(): number {
  return performance.now();
}

type Phase =
  | { kind: "falling" }
  | { kind: "submitting" }
  | { kind: "revealed"; result: AnswerResult }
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
      setPhase({ kind: "revealed", result });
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

  return (
    <section className="flex flex-col gap-4" aria-live="polite">
      <header className="flex items-center justify-between gap-3">
        <span className="font-medium">
          Question {index + 1}/{questions.length}
        </span>
        <DifficultyBadge difficulty={question.difficulty} />
        <span className="font-semibold text-primary">{score} pts</span>
      </header>

      <div
        key={`area-${index}`}
        className="relative h-[45dvh] overflow-hidden rounded-lg border-2 border-border bg-muted/40"
      >
        <div
          className={`asteroid absolute left-3 right-3 flex min-h-16 items-center justify-center rounded-full border-2 px-4 py-2 text-center text-lg font-semibold leading-tight ${
            destroyed
              ? "asteroid-exploding border-success bg-success/15"
              : crashed
                ? "border-danger bg-danger/15"
                : "border-border bg-card"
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
            className={`text-lg font-semibold ${revealed.result.correct ? "text-success" : "text-danger"}`}
          >
            {revealed.result.correct
              ? `Détruit ! +${revealed.result.points} pts`
              : `Raté, la réponse était ${question.choices[revealed.result.correctIndex]}`}
          </p>
          {revealed.result.explanation ? (
            <p className="text-muted-foreground">{revealed.result.explanation}</p>
          ) : null}
          {revealed.result.lesson ? (
            <LessonSheet
              lesson={revealed.result.lesson}
              label={
                revealed.result.correct
                  ? "Voir la notion"
                  : `Revoir la notion : ${revealed.result.lesson.title}`
              }
              buttonStyle={{
                variant: revealed.result.correct ? "ghost" : "secondary",
                fullWidth: true,
              }}
            />
          ) : null}
          <Button size="lg" fullWidth onClick={next}>
            {nextLabel}
          </Button>
        </div>
      ) : null}

      {phase.kind === "missed" ? (
        <div className="flex flex-col gap-3">
          <p className="text-lg font-semibold text-warning">L&apos;astéroïde a touché ta base !</p>
          <Button size="lg" fullWidth onClick={next}>
            {nextLabel}
          </Button>
        </div>
      ) : null}

      {phase.kind === "error" ? (
        <div className="flex flex-col gap-3">
          <p role="alert" className="text-danger">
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
