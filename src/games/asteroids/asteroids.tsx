"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";

import { AnswerFeedback } from "@/components/play/answer-feedback";
import { Button, buttonClasses } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  ASTEROID_FALL_DURATION_MS,
  ASTEROID_TICK_MS,
  ASTEROID_UNTIMED_STOP,
} from "@/lib/config/game";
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
export function Asteroids({ questions, submitAnswer, onFinish, timing }: GameProps) {
  // Time the asteroid takes to land; null when the course has no time limit: it then
  // comes down at the base pace and hovers halfway, waiting for the answer (ADR 0015).
  const fallMs = timing.answerTimeLimitMs;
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
      const elapsedMs = now() - startRef.current;
      if (fallMs === null) {
        setProgress(
          Math.min(ASTEROID_UNTIMED_STOP, asteroidProgress(elapsedMs, ASTEROID_FALL_DURATION_MS)),
        );
        return;
      }
      const next = asteroidProgress(elapsedMs, fallMs);
      setProgress(next);
      if (next >= 1) setPhase({ kind: "missed" });
    }, ASTEROID_TICK_MS);
    return () => clearInterval(timer);
  }, [falling, index, fallMs]);

  // When the asteroid lands, the timeout is sent like an answer: the server records the miss
  // and reveals the right answer and its explanation (ADR 0013).
  useEffect(() => {
    if (phase.kind !== "missed" || !question) return;
    let cancelled = false;
    submitAnswer({
      questionId: question.id,
      elapsedMs: fallMs ?? 0,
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
  }, [phase.kind, question, submitAnswer, fallMs]);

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
  // The asteroid reached the base: impact and shake.
  const landed = phase.kind === "missed" || revealed?.timedOut === true;
  const isLast = index + 1 >= questions.length;
  const nextLabel = isLast ? "Terminer" : "Question suivante";

  const remainingMs = fallMs === null ? 0 : (1 - progress) * fallMs;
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

      {fallMs === null ? null : (
        <div
          role="progressbar"
          aria-label="Temps restant"
          aria-valuemin={0}
          aria-valuemax={fallMs}
          aria-valuenow={Math.round(remainingMs)}
          className="h-3 w-full overflow-hidden bg-primary-soft"
        >
          <div
            className="h-full bg-primary transition-[width] ease-linear"
            style={{
              width: `${(remainingMs / fallMs) * 100}%`,
              transitionDuration: "var(--asteroid-tick-ms)",
            }}
          />
        </div>
      )}

      {/* Space is always dark, whatever the site theme: the subtree uses the dark tokens. */}
      <div
        key={`area-${index}`}
        data-theme="dark"
        className={`asteroid-field relative h-[45dvh] min-h-80 overflow-hidden rounded-md bg-background text-foreground ${landed ? "asteroid-shake" : ""}`}
        style={{ "--asteroid-progress": progress } as CSSProperties}
      >
        <SpaceBackdrop />
        {laser ? <Laser /> : null}
        <Base firing={laser} />
        <Rock
          prompt={question.prompt}
          state={destroyed ? "destroyed" : crashed ? "crashed" : "falling"}
        />
        {landed ? <Burst tone="danger" className="asteroid-impact" /> : null}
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
              : `${revealed.timedOut ? "L'astéroïde a touché ta base ! La" : "Raté, la"} réponse était ${question.choices[revealed.result.correctIndex]}`}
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

/** Star positions (left %, top %, size class, twinkles), fixed so the sky does not move between renders. */
const STARS = [
  [6, 12, "size-1", false],
  [14, 40, "size-0.5", true],
  [22, 8, "size-0.5", false],
  [31, 28, "size-1.5", true],
  [39, 62, "size-0.5", false],
  [47, 14, "size-0.5", true],
  [55, 46, "size-1", false],
  [63, 6, "size-0.5", false],
  [71, 34, "size-0.5", true],
  [79, 18, "size-1", false],
  [87, 52, "size-0.5", false],
  [94, 10, "size-1.5", true],
  [10, 70, "size-0.5", true],
  [26, 82, "size-1", false],
  [4, 50, "size-0.5", false],
  [50, 74, "size-0.5", true],
  [68, 74, "size-0.5", false],
  [90, 78, "size-1", true],
] as const;

/** Space behind the asteroid: stars, some twinkling, and a ringed planet far away. Decorative. */
function SpaceBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {STARS.map(([left, top, size, twinkles], i) => (
        <span
          key={`${left}-${top}`}
          className={`absolute rounded-full bg-foreground ${size} ${twinkles ? "asteroid-twinkle" : "opacity-60"}`}
          style={
            {
              left: `${left}%`,
              top: `${top}%`,
              "--twinkle-delay": `${(i % 5) * 0.45}s`,
            } as CSSProperties
          }
        />
      ))}
      {/* Ringed planet, half out of the frame so the asteroid stays the main subject. */}
      <div className="absolute -right-6 top-5 size-24 sm:size-28">
        <span className="absolute inset-0 rounded-full bg-secondary opacity-80" />
        <span className="absolute inset-x-0 top-0 h-1/2 rounded-t-full bg-foreground opacity-10" />
        <span className="absolute left-[-35%] top-1/2 h-8 w-[170%] -translate-y-1/2 -rotate-12 rounded-[50%] border-[3px] border-accent opacity-70" />
      </div>
      <span className="absolute left-[8%] top-[22%] size-5 rounded-full bg-border-strong opacity-50" />
    </div>
  );
}

/** Lumpy outline of the rock, stretched to the size of the question it carries. */
const ROCK_BODY =
  "M14 18 L30 6 L62 3 L84 8 L112 2 L148 5 L174 10 L192 22 L197 38 L186 52 L160 57 L128 55 L100 59 L66 56 L36 58 L12 50 L3 34 Z";
/** Shadowed lower side and lit upper-left facet: two flat tones give the rock its volume. */
const ROCK_SHADOW =
  "M3 34 L12 50 L36 58 L66 56 L100 59 L128 55 L160 57 L186 52 L197 38 L180 46 L150 49 L120 47 L90 51 L60 48 L30 50 L12 44 Z";
const ROCK_LIGHT = "M14 18 L30 6 L62 3 L84 8 L66 11 L38 12 L22 22 Z";

/** Craters (left or right %, top %, size class), kept near the edges, away from the text. */
const CRATERS = [
  { side: "left", x: 5, y: 34, size: "size-4" },
  { side: "left", x: 15, y: 62, size: "size-2.5" },
  { side: "right", x: 6, y: 28, size: "size-5" },
  { side: "right", x: 18, y: 64, size: "size-3" },
] as const;

const ROCK_TONES = {
  falling: { fill: "fill-answer-d", text: "text-on-answer" },
  destroyed: { fill: "fill-success", text: "text-on-success" },
  crashed: { fill: "fill-danger", text: "text-on-danger" },
} as const;

/**
 * The falling asteroid, carrying the question. On fire while it falls; once
 * the verdict is in, green (destroyed, with an explosion) or red (it got
 * through). Its height comes from `--asteroid-progress` (see globals.css).
 */
function Rock({ prompt, state }: { prompt: string; state: keyof typeof ROCK_TONES }) {
  const tone = ROCK_TONES[state];
  return (
    <div
      className={`asteroid absolute left-1/2 flex w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 items-center justify-center px-10 py-7 text-center text-lg font-bold leading-tight ${tone.text}`}
    >
      {state === "falling" ? <Flames /> : null}
      {state === "destroyed" ? <Burst tone="success" debris /> : null}
      <svg
        aria-hidden="true"
        viewBox="0 0 200 60"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
      >
        <path d={ROCK_BODY} className={`${tone.fill} transition-[fill] duration-150`} />
        <path d={ROCK_SHADOW} className="fill-background opacity-25" />
        <path d={ROCK_LIGHT} className="fill-foreground opacity-20" />
      </svg>
      {state === "falling"
        ? CRATERS.map((crater) => (
            <span
              key={`${crater.side}-${crater.x}`}
              aria-hidden="true"
              className={`absolute rounded-full bg-background opacity-25 ${crater.size}`}
              style={{ [crater.side]: `${crater.x}%`, top: `${crater.y}%` }}
            />
          ))
        : null}
      <span className="relative">{prompt}</span>
    </div>
  );
}

/** Fire trail above the falling rock: it is entering the atmosphere. */
function Flames() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 50"
      preserveAspectRatio="none"
      className="asteroid-flame absolute bottom-[75%] left-1/2 h-24 w-[60%] -translate-x-1/2"
    >
      <path d="M4 50 C10 30 30 14 50 0 C70 14 90 30 96 50 Z" className="fill-danger opacity-70" />
      <path d="M20 50 C26 34 38 22 50 12 C62 22 74 34 80 50 Z" className="fill-accent" />
      <path
        d="M36 50 C40 40 45 34 50 28 C55 34 60 40 64 50 Z"
        className="fill-foreground opacity-80"
      />
    </svg>
  );
}

/** Points of a 12-branch star, for the explosions. */
const BURST_POINTS = Array.from({ length: 24 }, (_, i) => {
  const angle = (Math.PI * i) / 12;
  const radius = i % 2 === 0 ? 50 : 26;
  return `${(50 + radius * Math.sin(angle)).toFixed(1)},${(50 - radius * Math.cos(angle)).toFixed(1)}`;
}).join(" ");

/** Rock shards thrown out of a destroyed asteroid: direction (rem) and spin. */
const DEBRIS = [
  { dx: "-9rem", dy: "-3rem", rot: "-120deg" },
  { dx: "8rem", dy: "-4rem", rot: "140deg" },
  { dx: "-7rem", dy: "3.5rem", rot: "90deg" },
  { dx: "9rem", dy: "2.5rem", rot: "-80deg" },
  { dx: "-1rem", dy: "-5rem", rot: "200deg" },
  { dx: "2rem", dy: "4.5rem", rot: "-160deg" },
] as const;

/**
 * Flat explosion: an accent star around a coloured core, with optional shards.
 * Plays once and fades (see globals.css); hidden when motion is reduced.
 */
function Burst({
  tone,
  debris = false,
  className = "asteroid-burst",
}: {
  tone: "success" | "danger";
  debris?: boolean;
  className?: string;
}) {
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 100 100" className={`${className} absolute size-56`}>
        <polygon points={BURST_POINTS} className="fill-accent" />
        <polygon
          points={BURST_POINTS}
          transform="translate(50 50) scale(0.55) rotate(15) translate(-50 -50)"
          className={tone === "success" ? "fill-success" : "fill-danger"}
        />
      </svg>
      {debris
        ? DEBRIS.map((shard) => (
            <span
              key={`${shard.dx}-${shard.dy}`}
              aria-hidden="true"
              className="asteroid-debris absolute size-4 bg-answer-d"
              style={
                {
                  "--dx": shard.dx,
                  "--dy": shard.dy,
                  "--rot": shard.rot,
                  clipPath: "polygon(50% 0, 100% 40%, 75% 100%, 10% 85%, 0 30%)",
                } as CSSProperties
              }
            />
          ))
        : null}
    </>
  );
}

/** The laser beam, from the cannon to the asteroid: a glow around a bright core. */
function Laser() {
  return (
    <div aria-hidden="true" className="asteroid-laser absolute left-1/2 w-4 -translate-x-1/2">
      <span className="absolute inset-0 rounded-full bg-accent opacity-30" />
      <span className="absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 bg-accent" />
      <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-foreground" />
    </div>
  );
}

/**
 * The student's base at the bottom of the play area: a planet edge with two
 * domes and the cannon in the middle, which flashes when it fires.
 */
function Base({ firing }: { firing: boolean }) {
  return (
    <div
      role="img"
      aria-label="Ta base"
      className="asteroid-base pointer-events-none absolute inset-x-0 bottom-0"
    >
      {/* Far ridge, then the ground: two flat layers. */}
      <div className="absolute -top-3 left-1/2 h-24 w-[240%] -translate-x-1/2 rounded-[50%] bg-primary-soft" />
      <div className="absolute inset-x-0 top-0 h-24">
        <div className="absolute left-1/2 top-0 h-24 w-[220%] -translate-x-1/2 rounded-[50%] bg-primary" />
        <span className="absolute left-[10%] top-3 h-1.5 w-8 rounded-full bg-background opacity-25" />
        <span className="absolute left-[38%] top-5 h-1.5 w-5 rounded-full bg-background opacity-25" />
        <span className="absolute right-[30%] top-3 h-1.5 w-6 rounded-full bg-background opacity-25" />
        <span className="absolute right-[8%] top-5 h-1.5 w-9 rounded-full bg-background opacity-25" />
      </div>
      {/* Domes of the base, each with a lit window. */}
      {(["left-[20%]", "right-[20%]"] as const).map((position) => (
        <div key={position} className={`absolute bottom-full ${position} h-6 w-12`}>
          <span className="absolute inset-0 rounded-t-full bg-secondary" />
          <span className="absolute bottom-1.5 left-1/2 size-2 -translate-x-1/2 rounded-full bg-accent" />
        </div>
      ))}
      {/* Cannon: barrel on a turret. */}
      <div className="absolute bottom-full left-1/2 flex -translate-x-1/2 flex-col items-center">
        {firing ? <span className="size-4 -mb-2 rounded-full bg-accent" /> : null}
        <span className="h-5 w-3 rounded-t-sm bg-foreground" />
        <span className="h-7 w-16 rounded-t-full bg-primary-strong" />
      </div>
    </div>
  );
}
