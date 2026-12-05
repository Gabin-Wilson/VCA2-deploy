"use client";

import { useEffect, useRef, useState } from "react";

import { AnswerFeedback } from "@/components/play/answer-feedback";
import { Button } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { ANSWER_TIME_LIMIT_MS } from "@/lib/config/game";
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
  | { kind: "revealed"; choice: number; result: AnswerResult }
  | { kind: "timeout" }
  | { kind: "error"; message: string };

/**
 * Quiz chrono: one question at a time, a countdown, and a speed bonus decided
 * by the server. A question left unanswered scores nothing and is not sent.
 */
export function QuizChrono({ questions, submitAnswer, onFinish }: GameProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: "answering" });
  const [remainingMs, setRemainingMs] = useState(ANSWER_TIME_LIMIT_MS);
  const [score, setScore] = useState(0);
  const startRef = useRef(0);

  const question = questions[index];
  const answering = phase.kind === "answering";

  useEffect(() => {
    if (!answering) return;
    startRef.current = now();
    const timer = setInterval(() => {
      const left = ANSWER_TIME_LIMIT_MS - (now() - startRef.current);
      if (left <= 0) {
        setRemainingMs(0);
        setPhase({ kind: "timeout" });
      } else {
        setRemainingMs(left);
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [answering, index]);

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
    setRemainingMs(ANSWER_TIME_LIMIT_MS);
    setPhase({ kind: "answering" });
  }

  const revealed = phase.kind === "revealed" ? phase : null;
  const isLast = index + 1 >= questions.length;

  return (
    <section className="flex flex-col gap-5" aria-live="polite">
      <header className="flex items-center justify-between gap-3">
        <span className="font-medium">
          Question {index + 1}/{questions.length}
        </span>
        <DifficultyBadge difficulty={question.difficulty} />
        <span className="font-semibold text-primary">{score} pts</span>
      </header>

      <div
        role="progressbar"
        aria-label="Temps restant"
        aria-valuemin={0}
        aria-valuemax={ANSWER_TIME_LIMIT_MS}
        aria-valuenow={Math.round(remainingMs)}
        className="h-3 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full bg-primary transition-[width] duration-100 ease-linear"
          style={{ width: `${(remainingMs / ANSWER_TIME_LIMIT_MS) * 100}%` }}
        />
      </div>

      <h2 className="text-xl font-semibold leading-8">{question.prompt}</h2>

      <ul className="flex flex-col gap-3">
        {question.choices.map((choice, i) => {
          let tone = "border-border bg-card";
          if (revealed) {
            if (i === revealed.result.correctIndex) tone = "border-success bg-success/15";
            else if (i === revealed.choice) tone = "border-danger bg-danger/15";
          } else if (phase.kind === "timeout" || phase.kind === "error") {
            tone = "border-border bg-card opacity-60";
          }
          return (
            <li key={i}>
              <button
                type="button"
                disabled={!answering}
                onClick={() => void choose(i)}
                className={`min-h-14 w-full rounded-lg border-2 px-4 py-3 text-left text-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${tone} ${answering ? "hover:bg-muted" : ""}`}
              >
                {choice}
              </button>
            </li>
          );
        })}
      </ul>

      {revealed ? (
        <div className="flex flex-col gap-3">
          <p
            className={`text-lg font-semibold ${revealed.result.correct ? "text-success" : "text-danger"}`}
          >
            {revealed.result.correct ? `Bravo ! +${revealed.result.points} pts` : "Raté, +0 pt"}
          </p>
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
