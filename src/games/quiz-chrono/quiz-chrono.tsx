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
import type { GameProps } from "@/lib/game/contract";
import type { AnswerResult } from "@/lib/game/types";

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
 * Quiz chrono: one question at a time, a countdown, and a speed bonus decided
 * by the server. A question left unanswered scores nothing and is not sent.
 */
export function QuizChrono({ questions, submitAnswer, onFinish, timing }: GameProps) {
  // Time to answer; null when the course plays without a time limit (ADR 0015).
  const limitMs = timing.answerTimeLimitMs;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: "answering" });
  const [remainingMs, setRemainingMs] = useState(limitMs ?? 0);
  const [score, setScore] = useState(0);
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
      setPhase({ kind: "revealed", choice, result });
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
  const isLast = index + 1 >= questions.length;

  return (
    <section className="flex flex-col gap-5" aria-live="polite">
      <header className="flex items-center justify-between gap-3">
        <span className="font-medium">
          Question {index + 1}/{questions.length}
        </span>
        <DifficultyBadge difficulty={question.difficulty} />
        <span className="font-display text-xl font-semibold tabular-nums text-primary">
          {score} pts
        </span>
      </header>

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

      <h2 className="text-2xl font-bold leading-9 sm:text-3xl sm:leading-10 lg:text-4xl lg:leading-tight">
        {question.prompt}
      </h2>

      {/* Equal rows, buttons filling them: every answer box has the size of the tallest. */}
      <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
        {question.choices.map((choice, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={!answering}
              onClick={() => void choose(i)}
              className={`flex h-full min-h-20 w-full items-center gap-3 rounded-md border-2 px-4 py-3 text-left text-xl font-bold leading-7 sm:min-h-28 lg:min-h-36 lg:px-6 lg:text-2xl lg:leading-8 transition-[background-color,border-color,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default ${answerClasses(i, answerState(i, answerPhase))}`}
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
              Temps écoulé ! La bonne réponse était «{" "}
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
          <Button size="lg" fullWidth onClick={next}>
            {isLast ? "Terminer" : "Question suivante"}
          </Button>
        </div>
      ) : null}

      {phase.kind === "timeout" ? (
        <div className="flex flex-col gap-3">
          <p className="text-lg font-semibold text-warning">Temps écoulé</p>
          <Button size="lg" fullWidth onClick={next}>
            {isLast ? "Terminer" : "Question suivante"}
          </Button>
        </div>
      ) : null}

      {phase.kind === "error" ? (
        <div className="flex flex-col gap-3">
          <p role="alert" className="text-danger">
            {phase.message}
          </p>
          <Button size="lg" fullWidth onClick={next}>
            {isLast ? "Terminer" : "Question suivante"}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
