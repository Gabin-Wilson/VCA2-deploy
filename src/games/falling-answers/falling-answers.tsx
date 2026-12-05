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
  | { kind: "revealed"; choice: number; result: AnswerResult; timedOut?: boolean }
  | { kind: "late" }
  | { kind: "error"; message: string };

/**
 * Falling answers: the choices fall from the top of the play area and the
 * student taps one before they reach the floor. A tap stops the fall and is
 * sent for grading; if nothing is tapped in time the question scores nothing
 * and is not sent.
 */
export function FallingAnswers({ questions, submitAnswer, onFinish, timing }: GameProps) {
  const { fallingDurationMs, fallingStaggerMs } = timing;
  // Without a time limit the answers land and wait on the ground (ADR 0015).
  const timed = timing.answerTimeLimitMs !== null;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: "falling" });
  const [score, setScore] = useState(0);
  const startRef = useRef(0);

  const question = questions[index];
  const falling = phase.kind === "falling";

  const lanes = useMemo(
    () => (question ? layoutChoices(question.id, question.choices.length, fallingStaggerMs) : []),
    [question, fallingStaggerMs],
  );
  const lastDelayMs = lanes.reduce((max, lane) => Math.max(max, lane.delayMs), 0);
  const totalMs = fallingDurationMs + lastDelayMs;

  useEffect(() => {
    if (!falling) return;
    startRef.current = now();
    if (!timed) return;
    // A timer rather than animationend: it also covers reduced-motion users, whose choices do not move.
    const timer = setTimeout(() => setPhase({ kind: "late" }), totalMs);
    return () => clearTimeout(timer);
  }, [falling, index, totalMs, timed]);

  // When the time runs out, the timeout is sent like an answer: the server records the miss
  // and reveals the right answer and its explanation (ADR 0013).
  useEffect(() => {
    if (phase.kind !== "late" || !question) return;
    let cancelled = false;
    submitAnswer({ questionId: question.id, elapsedMs: totalMs, timedOut: true }).then(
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
  }, [phase.kind, question, submitAnswer, totalMs]);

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

      {timed ? (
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
      ) : null}

      <h2 className="text-xl font-bold leading-8 sm:text-2xl sm:leading-9">{question.prompt}</h2>

      <div
        key={`area-${index}`}
        className="falling-field relative h-[60dvh] min-h-80 overflow-hidden rounded-md bg-primary-soft motion-reduce:grid motion-reduce:h-auto motion-reduce:min-h-0 motion-reduce:grid-cols-2 motion-reduce:gap-3 motion-reduce:p-3 motion-reduce:pb-16"
      >
        <FallingScenery />
        {renderOrder.map((i) => {
          const lane = lanes[i];
          const state = answerState(i, answerPhase);
          return (
            <button
              key={i}
              type="button"
              disabled={!falling}
              onClick={() => void choose(i)}
              className={`falling-item absolute z-10 flex h-14 w-[calc(50%-1.25rem)] items-center gap-2 rounded-md border-2 px-2 text-left text-sm font-bold leading-tight sm:text-base transition-[background-color,border-color,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default motion-reduce:static motion-reduce:h-auto motion-reduce:min-h-14 motion-reduce:w-auto motion-reduce:py-2 ${lane.column === 0 ? "left-3" : "right-3"} ${state === "correct" ? "z-20" : ""} ${revealed?.timedOut && state === "dimmed" ? "invisible" : ""} ${answerClasses(i, state)}`}
              style={
                {
                  "--falling-duration": `${fallingDurationMs}ms`,
                  "--falling-stack": lane.stack,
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
          {/* A miss shows no verdict box: the red answer and its cross already say it. A timeout
              has no red answer, so it says so and names the right one. */}
          {revealed.timedOut ? (
            <p className="rounded-md bg-warning-soft px-4 py-3 text-lg font-bold text-warning">
              Trop tard ! La bonne réponse était « {question.choices[revealed.result.correctIndex]}{" "}
              ».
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

      {phase.kind === "late" ? (
        <div className="flex flex-col gap-3">
          <p className="rounded-md bg-warning-soft px-4 py-3 text-lg font-bold text-warning">
            Trop tard ! Les réponses ont touché le sol.
          </p>
          <Button size="lg" fullWidth onClick={next}>
            {isLast ? "Terminer" : "Question suivante"}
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
            {isLast ? "Terminer" : "Question suivante"}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

/** Clouds as three flat discs each: left offset, top offset and scale, in the field. */
const CLOUDS = [
  { left: "8%", top: "10%", scale: 1 },
  { left: "62%", top: "26%", scale: 0.8 },
  { left: "28%", top: "52%", scale: 0.65 },
] as const;

/**
 * Decor of the play area: a sky with flat clouds, a dashed line between the two
 * lanes and the ground the answers must not reach. Purely decorative.
 */
function FallingScenery() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {CLOUDS.map((cloud) => (
        <div
          key={cloud.left}
          className="absolute h-10 w-28 opacity-80 dark-theme:opacity-15"
          style={{ left: cloud.left, top: cloud.top, transform: `scale(${cloud.scale})` }}
        >
          <span className="absolute bottom-0 left-0 h-6 w-28 rounded-full bg-card dark-theme:bg-foreground" />
          <span className="absolute bottom-2 left-4 size-10 rounded-full bg-card dark-theme:bg-foreground" />
          <span className="absolute bottom-2 left-12 size-12 rounded-full bg-card dark-theme:bg-foreground" />
        </div>
      ))}
      <div className="absolute inset-y-0 left-1/2 border-l-2 border-dashed border-card dark-theme:border-border-strong motion-reduce:hidden" />
      <div className="absolute inset-x-0 bottom-0 h-11 bg-answer-d">
        <div className="h-1.5 bg-answer-d-key dark-theme:bg-on-answer-key" />
      </div>
    </div>
  );
}
