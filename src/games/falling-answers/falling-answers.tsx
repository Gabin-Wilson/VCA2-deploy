"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { AnswerFeedback } from "@/components/play/answer-feedback";
import {
  AnswerContent,
  answerClasses,
  answerState,
  type AnswerPhase,
} from "@/components/ui/answer";
import { Button } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { FALLING_DURATION_MS, FALLING_STAGGER_MS } from "@/lib/config/game";
import type { GameProps } from "@/lib/game/contract";
import type { AnswerResult } from "@/lib/game/types";

import { layoutChoices } from "./lanes";

/** Monotonic clock in milliseconds, wrapped so event handlers read it outside render. */
function now(): number {
  return performance.now();
}

type Phase =
  | { kind: "falling" }
  | { kind: "submitting"; choice: number }
  | { kind: "revealed"; choice: number; result: AnswerResult }
  | { kind: "late" }
  | { kind: "error"; message: string };

/**
 * Falling answers: the choices fall from the top of the play area and the
 * student taps one before they reach the floor. A tap stops the fall and is
 * sent for grading; if nothing is tapped in time the question scores nothing
 * and is not sent.
 */
export function FallingAnswers({ questions, submitAnswer, onFinish }: GameProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: "falling" });
  const [score, setScore] = useState(0);
  const startRef = useRef(0);

  const question = questions[index];
  const falling = phase.kind === "falling";

  const lanes = useMemo(
    () => (question ? layoutChoices(question.id, question.choices.length, FALLING_STAGGER_MS) : []),
    [question],
  );
  const lastDelayMs = lanes.reduce((max, lane) => Math.max(max, lane.delayMs), 0);
  const totalMs = FALLING_DURATION_MS + lastDelayMs;

  useEffect(() => {
    if (!falling) return;
    startRef.current = now();
    // A timer rather than animationend: it also covers reduced-motion users, whose choices do not move.
    const timer = setTimeout(() => setPhase({ kind: "late" }), totalMs);
    return () => clearTimeout(timer);
  }, [falling, index, totalMs]);

  if (!question) return null;

  async function choose(choice: number) {
    if (!falling) return;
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
    setPhase({ kind: "falling" });
  }

  const revealed = phase.kind === "revealed" ? phase : null;
  // The right answer only exists once the server revealed it; until then the tapped one waits.
  const answerPhase: AnswerPhase = revealed
    ? { revealed: { choice: revealed.choice, correctIndex: revealed.result.correctIndex } }
    : phase.kind === "submitting"
      ? { pendingChoice: phase.choice }
      : { closed: !falling };
  const isLast = index + 1 >= questions.length;
  const playState = falling ? "running" : "paused";
  // Render in falling order so the reduced-motion static grid reads in that order too.
  const renderOrder = question.choices
    .map((_, i) => i)
    .sort((a, b) => lanes[a].delayMs - lanes[b].delayMs);

  return (
    <section className="flex flex-col gap-4" aria-live="polite">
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
        className="h-3 w-full overflow-hidden bg-primary-soft"
      >
        <div
          key={`bar-${index}`}
          className="falling-bar h-full bg-primary"
          style={
            {
              "--falling-total": `${totalMs}ms`,
              animationPlayState: playState,
            } as CSSProperties
          }
        />
      </div>

      <h2 className="text-xl font-bold leading-8 sm:text-2xl sm:leading-9">{question.prompt}</h2>

      <div
        key={`area-${index}`}
        className="relative h-[60dvh] overflow-hidden rounded-md border border-border bg-muted motion-reduce:grid motion-reduce:h-auto motion-reduce:grid-cols-2 motion-reduce:gap-3 motion-reduce:p-3"
      >
        {renderOrder.map((i) => {
          const lane = lanes[i];
          const state = answerState(i, answerPhase);
          return (
            <button
              key={i}
              type="button"
              disabled={!falling}
              onClick={() => void choose(i)}
              className={`falling-item absolute flex h-14 w-[calc(50%-0.75rem)] items-center gap-2 rounded-md border-2 px-2 text-left text-sm font-bold leading-tight transition-[background-color,border-color,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default motion-reduce:static motion-reduce:h-auto motion-reduce:min-h-14 motion-reduce:w-auto motion-reduce:py-2 ${lane.column === 0 ? "left-2" : "right-2"} ${answerClasses(i, state)}`}
              style={
                {
                  "--falling-duration": `${FALLING_DURATION_MS}ms`,
                  "--falling-delay": `${lane.delayMs}ms`,
                  animationPlayState: playState,
                } as CSSProperties
              }
            >
              <AnswerContent index={i} state={state}>
                {question.choices[i]}
              </AnswerContent>
            </button>
          );
        })}
      </div>

      {revealed ? (
        <div className="flex flex-col gap-3">
          {/* A miss shows no verdict box: the red answer and its cross already say it. */}
          {revealed.result.correct ? (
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

      {phase.kind === "late" ? (
        <div className="flex flex-col gap-3">
          <p className="text-lg font-semibold text-warning">Trop tard !</p>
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
