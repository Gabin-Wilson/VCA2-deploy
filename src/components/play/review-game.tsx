"use client";

import { useEffect, useRef, useState } from "react";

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
  // The right answer only exists once the server revealed it; until then the chosen one waits.
  const answerPhase: AnswerPhase = revealed
    ? { revealed: { choice: revealed.choice, correctIndex: revealed.result.correctIndex } }
    : phase.kind === "submitting"
      ? { pendingChoice: phase.choice }
      : { closed: !answering };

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
          <p
            className={`rounded-md px-4 py-3 text-lg font-bold ${revealed.result.correct ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}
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
