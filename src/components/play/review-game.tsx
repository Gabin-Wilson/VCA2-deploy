"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import type { GameProps } from "@/lib/game/contract";
import type { AnswerResult } from "@/lib/game/types";

import { AnswerFeedback } from "./answer-feedback";

/** Monotonic clock in milliseconds, wrapped so event handlers read it outside render. */
function now(): number {
  return performance.now();
}

type Phase =
  | { kind: "answering" }
  | { kind: "submitting"; choice: number }
  | { kind: "revealed"; choice: number; result: AnswerResult }
  | { kind: "error"; message: string };

/**
 * "Réviser mes erreurs": the questions the student last missed, one at a
 * time, with no timer and no points. Each verdict shows the explanations and
 * the lesson, so the student fixes the notion before moving on. Follows the
 * mini-game contract so the game runner drives it like any game.
 */
export function ReviewGame({ questions, submitAnswer, onFinish }: GameProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: "answering" });
  const [fixed, setFixed] = useState(0);
  const startRef = useRef(0);

  useEffect(() => {
    startRef.current = now();
  }, []);

  const question = questions[index];
  if (!question) return null;
  const answering = phase.kind === "answering";
  const isLast = index + 1 >= questions.length;

  async function choose(choice: number) {
    if (!answering) return;
    // No timer here, but the server still expects a duration.
    const elapsedMs = Math.round(now() - startRef.current);
    setPhase({ kind: "submitting", choice });
    try {
      const result = await submitAnswer({
        questionId: question.id,
        choiceIndex: choice,
        elapsedMs,
      });
      if (result.correct) setFixed((n) => n + 1);
      setPhase({ kind: "revealed", choice, result });
    } catch (error) {
      setPhase({
        kind: "error",
        message: error instanceof Error ? error.message : "Réponse non envoyée.",
      });
    }
  }

  function next() {
    if (isLast) {
      onFinish({ points: 0 });
      return;
    }
    setIndex(index + 1);
    startRef.current = now();
    setPhase({ kind: "answering" });
  }

  const revealed = phase.kind === "revealed" ? phase : null;

  return (
    <section className="flex flex-col gap-5" aria-live="polite">
      <header className="flex items-center justify-between gap-3">
        <span className="font-medium">
          Révision {index + 1}/{questions.length}
        </span>
        <DifficultyBadge difficulty={question.difficulty} />
        <span className="font-semibold text-success">
          {fixed} corrigée{fixed > 1 ? "s" : ""}
        </span>
      </header>

      <h2 className="text-xl font-semibold leading-8">{question.prompt}</h2>

      <ul className="flex flex-col gap-3">
        {question.choices.map((choice, i) => {
          let tone = "border-border bg-card";
          if (revealed) {
            if (i === revealed.result.correctIndex) tone = "border-success bg-success/15";
            else if (i === revealed.choice) tone = "border-danger bg-danger/15";
          } else if (phase.kind === "error") {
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
            {revealed.result.correct ? "Corrigé !" : "Encore raté, lis la fiche."}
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
