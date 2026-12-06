"use client";

import { useEffect, useRef, useState } from "react";

import { AnswerFeedback } from "@/components/play/answer-feedback";
import {
  AnswerContent,
  answerClasses,
  answerState,
  type AnswerPhase,
} from "@/components/ui/answer";
import { Button } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { SURVIVAL_LIVES } from "@/lib/config/game";
import type { GameProps } from "@/lib/game/contract";
import type { AnswerResult } from "@/lib/game/types";

import { isGameOver, nextLives } from "./lives";

/** Interval between two refreshes of the countdown bar, in milliseconds. */
const TICK_MS = 100;

/** Monotonic clock in milliseconds, wrapped so event handlers read it outside render. */
function now(): number {
  return performance.now();
}

type Phase =
  | { kind: "answering" }
  | { kind: "submitting"; choice: number }
  | { kind: "revealed"; choice: number; result: AnswerResult; timedOut?: boolean }
  | { kind: "timeout" }
  | { kind: "error"; message: string };

/**
 * Survie: questions get harder one after the other, a wrong answer or a
 * timeout costs a life, and the run ends when no life is left or the
 * questions run out.
 */
export function Survival({ questions, submitAnswer, onFinish, timing }: GameProps) {
  // Time to answer; null when the course plays without a time limit (ADR 0015).
  const limitMs = timing.answerTimeLimitMs;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: "answering" });
  const [remainingMs, setRemainingMs] = useState(limitMs ?? 0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(SURVIVAL_LIVES);
  const [streak, setStreak] = useState(0);
  const startRef = useRef(0);

  const question = questions[index];
  const answering = phase.kind === "answering";

  useEffect(() => {
    if (!answering) return;
    startRef.current = now();
    if (limitMs === null) return;
    const timer = setInterval(() => {
      const left = limitMs - (now() - startRef.current);
      if (left <= 0) {
        setRemainingMs(0);
        // A timeout is a miss: no API call, the question simply costs a life.
        setLives((l) => nextLives(l, false));
        setStreak(0);
        setPhase({ kind: "timeout" });
      } else {
        setRemainingMs(left);
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [answering, index, limitMs]);

  // When the time runs out, the timeout is sent like an answer: the server records the miss
  // and reveals the right answer and its explanation (ADR 0013).
  useEffect(() => {
    if (phase.kind !== "timeout" || !question) return;
    let cancelled = false;
    submitAnswer({ questionId: question.id, elapsedMs: limitMs ?? 0, timedOut: true }).then(
      (result) => {
        if (cancelled) return;
        setScore(result.runPoints);
        setPhase({ kind: "revealed", choice: -1, result, timedOut: true });
      },
      () => {
        // Not revealed (network, run over): the timeout screen stays, with its button.
      },
    );
    return () => {
      cancelled = true;
    };
  }, [phase.kind, question, submitAnswer, limitMs]);

  if (!question) return null;

  async function choose(choice: number) {
    if (!answering) return;
    const elapsedMs = Math.round(now() - startRef.current);
    setPhase({ kind: "submitting", choice });
    try {
      const result = await submitAnswer({
        questionId: question.id,
        choiceIndex: choice,
        elapsedMs,
      });
      setScore(result.runPoints);
      setLives((l) => nextLives(l, result.correct));
      setStreak((s) => (result.correct ? s + 1 : 0));
      setPhase({ kind: "revealed", choice, result });
    } catch (error) {
      setPhase({
        kind: "error",
        message: error instanceof Error ? error.message : "Réponse non envoyée.",
      });
    }
  }

  function next() {
    if (isGameOver(lives, index, questions.length)) {
      onFinish({ points: score });
      return;
    }
    setIndex(index + 1);
    setRemainingMs(limitMs ?? 0);
    setPhase({ kind: "answering" });
  }

  const revealed = phase.kind === "revealed" ? phase : null;
  // The right answer only exists once the server revealed it; until then the chosen one waits.
  const answerPhase: AnswerPhase = revealed
    ? { revealed: { choice: revealed.choice, correctIndex: revealed.result.correctIndex } }
    : phase.kind === "submitting"
      ? { pendingChoice: phase.choice }
      : { closed: !answering };
  const over = isGameOver(lives, index, questions.length);
  const outOfQuestions = lives > 0 && index + 1 >= questions.length;
  const continueLabel = over ? "Terminer" : "Continuer";

  return (
    <section className="flex flex-col gap-5" aria-live="polite">
      <header className="flex items-center justify-between gap-3">
        <span
          className="flex gap-1"
          role="img"
          aria-label={`${lives} vie${lives > 1 ? "s" : ""} restante${lives > 1 ? "s" : ""}`}
        >
          {Array.from({ length: SURVIVAL_LIVES }, (_, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              aria-hidden="true"
              className={`size-7 ${i < lives ? "text-danger" : "text-border-strong opacity-50"}`}
              fill="currentColor"
            >
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
          ))}
        </span>
        <span className="font-display text-xl font-semibold tabular-nums text-primary">
          {score} pts
        </span>
      </header>

      <div className="flex items-center justify-between gap-3">
        <span className="font-medium">
          Question {index + 1}/{questions.length}
        </span>
        <DifficultyBadge difficulty={question.difficulty} />
        <span className="text-muted-foreground">Série : {streak}</span>
      </div>

      {limitMs === null ? null : (
        <div
          role="progressbar"
          aria-label="Temps restant"
          aria-valuemin={0}
          aria-valuemax={limitMs}
          aria-valuenow={Math.round(remainingMs)}
          className="h-3 w-full overflow-hidden bg-primary-soft"
        >
          <div
            className="h-full bg-primary transition-[width] duration-100 ease-linear"
            style={{ width: `${(remainingMs / limitMs) * 100}%` }}
          />
        </div>
      )}

      <h2 className="text-xl font-bold leading-8 sm:text-2xl sm:leading-9">{question.prompt}</h2>

      {/* Equal rows, buttons filling them: every answer box has the size of the tallest. */}
      <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
        {question.choices.map((choice, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={!answering}
              onClick={() => void choose(i)}
              className={`flex h-full min-h-16 w-full items-center gap-3 rounded-md border-2 px-4 py-3 text-left text-lg font-bold leading-6 transition-[background-color,border-color,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default ${answerClasses(i, answerState(i, answerPhase))}`}
            >
              <AnswerContent index={i} state={answerState(i, answerPhase)}>
                {choice}
              </AnswerContent>
            </button>
          </li>
        ))}
      </ul>

      {revealed ? (
        <div className="flex flex-col gap-3">
          {/* A miss shows no verdict box: the red answer and its cross already say it. A timeout
              has no red answer, so it says so and names the right one. */}
          {revealed.timedOut ? (
            <p className="rounded-md bg-warning-soft px-4 py-3 text-lg font-bold text-warning">
              Temps écoulé, tu perds une vie. La bonne réponse était «{" "}
              {question.choices[revealed.result.correctIndex]} ».
            </p>
          ) : revealed.result.correct ? (
            <p className="rounded-md bg-success-soft px-4 py-3 text-lg font-bold text-success">
              Bravo ! +{revealed.result.points} pts
            </p>
          ) : null}
          <AnswerFeedback
            result={revealed.result}
            choice={revealed.choice}
            choices={question.choices}
          />
          {outOfQuestions ? <p className="font-semibold">Bravo, tu as tout répondu !</p> : null}
          {lives <= 0 ? (
            <p className="font-semibold text-danger">Plus de vies, fin de partie.</p>
          ) : null}
          <Button size="lg" fullWidth onClick={next}>
            {continueLabel}
          </Button>
        </div>
      ) : null}

      {phase.kind === "timeout" ? (
        <div className="flex flex-col gap-3">
          <p className="text-lg font-semibold text-warning">Temps écoulé, tu perds une vie</p>
          {outOfQuestions ? <p className="font-semibold">Bravo, tu as tout répondu !</p> : null}
          {lives <= 0 ? (
            <p className="font-semibold text-danger">Plus de vies, fin de partie.</p>
          ) : null}
          <Button size="lg" fullWidth onClick={next}>
            {continueLabel}
          </Button>
        </div>
      ) : null}

      {phase.kind === "error" ? (
        <div className="flex flex-col gap-3">
          <p role="alert" className="text-danger">
            {phase.message}
          </p>
          <Button size="lg" fullWidth onClick={next}>
            {isGameOver(lives, index, questions.length) ? "Terminer" : "Continuer"}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
