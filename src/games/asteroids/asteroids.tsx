"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type RefObject,
} from "react";

import { AnswerFeedback } from "@/components/play/answer-feedback";
import { Button, buttonClasses } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  ASTEROID_FALL_DURATION_MS,
  ASTEROID_MAX_ON_SCREEN,
  ASTEROID_SPAWN_SHARE,
  ASTEROID_TICK_MS,
  ASTEROID_UNTIMED_STOP,
} from "@/lib/config/game";
import type { GameProps } from "@/lib/game/contract";
import type { AnswerResult } from "@/lib/game/types";

import {
  ASTEROID_LANES,
  advanceWave,
  asteroidProgress,
  isSubmittableNumber,
  isWaveOver,
  removeAsteroid,
  sanitizeNumberInput,
  startWave,
  toggleSign,
  type Wave,
  type WaveAsteroid,
  type WaveRules,
} from "./field";

/** Monotonic clock in milliseconds, wrapped so event handlers read it outside render. */
function now(): number {
  return performance.now();
}

/**
 * What the game is doing. Asteroids fall only while `playing`: a shot being
 * graded, a verdict or an error pauses the whole field, so the student can
 * read the explanation without losing another asteroid meanwhile.
 */
type Phase =
  | { kind: "playing" }
  | { kind: "submitting"; asteroid: WaveAsteroid }
  | {
      kind: "revealed";
      asteroid: WaveAsteroid;
      typed: string;
      result: AnswerResult;
      timedOut?: boolean;
    }
  | { kind: "missed"; asteroid: WaveAsteroid }
  | { kind: "error"; asteroid: WaveAsteroid; message: string };

/** A laser shot from the cannon tip to the target, in pixels of the play area. */
interface Shot {
  width: number;
  height: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

/**
 * Astéroïdes: round asteroids carrying the questions fall toward the base,
 * up to `ASTEROID_MAX_ON_SCREEN` at a time in separate lanes. The cannon
 * always aims at the lowest one, whose question is repeated above the answer
 * field; the student types the number to destroy it. The answer is graded by
 * the server; the game only learns the right one from the verdict. An
 * asteroid that lands is a miss, sent as a timeout (ADR 0013).
 */
export function Asteroids({ questions, submitAnswer, onFinish, timing }: GameProps) {
  // Time an asteroid takes to land; null when the course has no time limit: they then
  // come down at the base pace and hover halfway, waiting for the answer (ADR 0015).
  const fallMs = timing.answerTimeLimitMs;
  const paceMs = fallMs ?? ASTEROID_FALL_DURATION_MS;
  const rules: WaveRules = {
    total: questions.length,
    maxOnScreen: ASTEROID_MAX_ON_SCREEN,
    spawnEveryMs: Math.round(paceMs * ASTEROID_SPAWN_SHARE),
  };
  const [wave, setWaveState] = useState<Wave>(() => advanceWave(startWave(), 0, rules));
  // Mirror of `wave` for the timer, which reads the latest wave outside render.
  const waveRef = useRef(wave);
  const [phase, setPhase] = useState<Phase>({ kind: "playing" });
  const [score, setScore] = useState(0);
  const [resolved, setResolved] = useState(0);
  const [text, setText] = useState("");
  const [shot, setShot] = useState<Shot | null>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const cannonRef = useRef<HTMLSpanElement>(null);
  const rockRefs = useRef(new Map<number, HTMLDivElement>());
  const formRef = useRef<HTMLFormElement>(null);

  const playing = phase.kind === "playing";
  const target = wave.asteroids[0];

  function setWave(next: Wave) {
    waveRef.current = next;
    setWaveState(next);
  }

  function progressOf(asteroid: WaveAsteroid): number {
    const progress = asteroidProgress(wave.clockMs - asteroid.spawnedAtMs, paceMs);
    return fallMs === null ? Math.min(ASTEROID_UNTIMED_STOP, progress) : progress;
  }

  // The game clock only runs while playing; a slow tick (tab in the background)
  // counts at most a few ticks, so nothing jumps to the base on return. When the
  // lowest asteroid reaches the base, the field pauses and the miss is recorded.
  useEffect(() => {
    if (!playing) return;
    let last = now();
    const timer = setInterval(() => {
      const current = now();
      const delta = Math.min(current - last, ASTEROID_TICK_MS * 4);
      last = current;
      const next = advanceWave(waveRef.current, delta, rules);
      setWave(next);
      const lowest = next.asteroids[0];
      if (
        fallMs !== null &&
        lowest &&
        asteroidProgress(next.clockMs - lowest.spawnedAtMs, fallMs) >= 1
      ) {
        setPhase({ kind: "missed", asteroid: lowest });
      }
    }, ASTEROID_TICK_MS);
    return () => clearInterval(timer);
    // The rules and the fall time only change with the run, which remounts the game.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  // A landed asteroid is sent as a timeout: the server records the miss and reveals the
  // right answer and its explanation (ADR 0013).
  useEffect(() => {
    if (phase.kind !== "missed") return;
    const { asteroid } = phase;
    let cancelled = false;
    submitAnswer({
      questionId: questions[asteroid.questionIndex].id,
      elapsedMs: paceMs,
      timedOut: true,
    }).then(
      (result) => {
        if (cancelled) return;
        setScore(result.runPoints);
        setPhase({ kind: "revealed", asteroid, typed: "", result, timedOut: true });
      },
      () => {
        // Not revealed (network, run over): the "touched your base" box stays, with its button.
      },
    );
    return () => {
      cancelled = true;
    };
  }, [phase, questions, submitAnswer, paceMs]);

  /** Measures the shot from the cannon tip to the bottom of the target, in the play area. */
  function aim(asteroid: WaveAsteroid): Shot | null {
    const field = fieldRef.current?.getBoundingClientRect();
    const cannon = cannonRef.current?.getBoundingClientRect();
    const rock = rockRefs.current.get(asteroid.questionIndex)?.getBoundingClientRect();
    if (!field || !cannon || !rock) return null;
    return {
      width: field.width,
      height: field.height,
      from: { x: cannon.left + cannon.width / 2 - field.left, y: cannon.top - field.top },
      to: {
        x: rock.left + rock.width / 2 - field.left,
        y: rock.bottom - rock.height * 0.06 - field.top,
      },
    };
  }

  async function fire(event: FormEvent) {
    event.preventDefault();
    if (!playing || !target || !isSubmittableNumber(text)) return;
    const typed = text.trim();
    setShot(aim(target));
    setPhase({ kind: "submitting", asteroid: target });
    try {
      const result = await submitAnswer({
        questionId: questions[target.questionIndex].id,
        elapsedMs: Math.round(wave.clockMs - target.spawnedAtMs),
        typed,
      });
      setScore(result.runPoints);
      setPhase({ kind: "revealed", asteroid: target, typed, result });
    } catch (error) {
      setPhase({
        kind: "error",
        asteroid: target,
        message: error instanceof Error ? error.message : "Réponse non envoyée.",
      });
    }
  }

  /** Clears the resolved asteroid and resumes the fall, or ends the run after the last one. */
  function resume() {
    if (phase.kind === "playing" || phase.kind === "submitting") return;
    const remaining = removeAsteroid(wave, phase.asteroid.questionIndex);
    if (isWaveOver(remaining, questions.length)) {
      onFinish({ points: score });
      return;
    }
    setResolved(resolved + 1);
    setWave(advanceWave(remaining, 0, rules));
    setText("");
    setShot(null);
    setPhase({ kind: "playing" });
    formRef.current?.querySelector("input")?.focus();
  }

  if (!target) return null;

  const revealed = phase.kind === "revealed" ? phase : null;
  const focus = phase.kind === "playing" ? null : phase.asteroid;
  const destroyed = revealed?.result.correct === true;
  // The laser shows the shot: while the server grades it, and on a hit.
  const laser = shot !== null && (phase.kind === "submitting" || destroyed);
  // An asteroid reached the base: impact and shake.
  const hitBase = phase.kind === "missed" || revealed?.timedOut === true;
  const lastOne = isWaveOver(removeAsteroid(wave, focus?.questionIndex ?? -1), questions.length);
  const nextLabel = lastOne ? "Terminer" : "Continuer";
  const targetQuestion = questions[target.questionIndex];
  const focusQuestion = focus ? questions[focus.questionIndex] : targetQuestion;

  const targetRemainingMs = fallMs === null ? 0 : (1 - progressOf(target)) * fallMs;
  const cssVars = { "--asteroid-tick-ms": `${ASTEROID_TICK_MS}ms` } as CSSProperties;

  return (
    <section className="flex flex-col gap-4" style={cssVars} aria-live="polite">
      <header className="flex items-center justify-between gap-3">
        <span className="font-medium">
          Astéroïdes {resolved}/{questions.length}
        </span>
        <span className="font-display text-xl font-semibold tabular-nums text-primary">
          {score} pts
        </span>
      </header>

      {/* Space is always dark, whatever the site theme: the subtree uses the dark tokens. */}
      <div
        ref={fieldRef}
        data-theme="dark"
        className={`asteroid-field relative h-[60dvh] min-h-96 overflow-hidden rounded-md bg-background text-foreground ${hitBase ? "asteroid-shake" : ""}`}
      >
        <SpaceBackdrop />
        {wave.asteroids.map((asteroid) => {
          const isFocus = focus?.questionIndex === asteroid.questionIndex;
          const state =
            isFocus && revealed
              ? revealed.result.correct
                ? "destroyed"
                : "crashed"
              : isFocus && phase.kind === "missed"
                ? "crashed"
                : "falling";
          return (
            <Rock
              key={asteroid.questionIndex}
              rockRef={(element) => {
                if (element) rockRefs.current.set(asteroid.questionIndex, element);
                else rockRefs.current.delete(asteroid.questionIndex);
              }}
              prompt={questions[asteroid.questionIndex].prompt}
              shape={asteroid.questionIndex % ROCK_SHAPES.length}
              lane={ASTEROID_LANES[asteroid.lane]}
              progress={progressOf(asteroid)}
              state={state}
              targeted={asteroid === target && (playing || isFocus)}
            />
          );
        })}
        {laser ? <Laser shot={shot} /> : null}
        <Base firing={laser} cannonRef={cannonRef} />
        {hitBase && focus ? (
          <div
            className="absolute inset-0"
            style={{ transform: `translateX(${ASTEROID_LANES[focus.lane] - 50}%)` }}
            aria-hidden="true"
          >
            <Burst tone="danger" className="asteroid-impact" />
          </div>
        ) : null}
      </div>

      {/* The question of the targeted asteroid, readable whatever its size on the rock. */}
      <div className="flex flex-col gap-2 rounded-md border-2 border-accent bg-card p-3 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Cible
          </span>
          <DifficultyBadge difficulty={focusQuestion.difficulty} />
        </div>
        <p className="font-display text-xl font-bold leading-tight sm:text-2xl">
          {focusQuestion.prompt}
        </p>
        {fallMs === null || !playing ? null : (
          <div
            role="progressbar"
            aria-label="Temps avant l'impact"
            aria-valuemin={0}
            aria-valuemax={fallMs}
            aria-valuenow={Math.round(targetRemainingMs)}
            className="h-2 w-full overflow-hidden bg-primary-soft"
          >
            <div
              className="h-full bg-primary transition-[width] ease-linear"
              style={{
                width: `${(targetRemainingMs / fallMs) * 100}%`,
                transitionDuration: "var(--asteroid-tick-ms)",
              }}
            />
          </div>
        )}
      </div>

      <form ref={formRef} onSubmit={(event) => void fire(event)} className="flex gap-2">
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setText(toggleSign(text))}
          disabled={!playing}
          aria-label="Changer le signe"
          className={`${buttonClasses({ variant: "secondary", size: "lg" })} shrink-0 px-4`}
        >
          ±
        </button>
        <Input
          value={text}
          onChange={(event) => setText(sanitizeNumberInput(event.target.value))}
          inputMode="decimal"
          enterKeyHint="send"
          autoComplete="off"
          autoFocus
          disabled={!playing}
          aria-label="Ta réponse (un nombre)"
          placeholder="Ta réponse"
          className="min-h-14 text-xl"
        />
        <Button type="submit" size="lg" disabled={!playing || !isSubmittableNumber(text)}>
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
              : `${revealed.timedOut ? "L'astéroïde a touché ta base ! La" : "Raté, la"} réponse était ${focusQuestion.choices[revealed.result.correctIndex]}`}
          </p>
          <AnswerFeedback result={revealed.result} choice={0} choices={[revealed.typed]} />
          <Button size="lg" fullWidth onClick={resume}>
            {nextLabel}
          </Button>
        </div>
      ) : null}

      {phase.kind === "missed" ? (
        <div className="flex flex-col gap-3">
          <p className="rounded-md bg-warning-soft px-4 py-3 text-lg font-bold text-warning">
            L&apos;astéroïde a touché ta base !
          </p>
          <Button size="lg" fullWidth onClick={resume}>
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
          <Button size="lg" fullWidth onClick={resume}>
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

/**
 * Outlines of the asteroids: near circles with a few bumps, so each rock looks
 * a little different. Radii are given every 30 degrees on a 100x100 box and
 * joined with smooth curves through the midpoints.
 */
const ROCK_RADII = [
  [46, 43, 47, 44, 46, 42, 47, 45, 43, 47, 44, 46],
  [44, 47, 43, 46, 45, 47, 42, 46, 47, 44, 46, 43],
  [47, 44, 46, 47, 43, 45, 47, 43, 46, 45, 47, 44],
] as const;

function blobPath(radii: readonly number[]): string {
  const points = radii.map((radius, i) => {
    const angle = (Math.PI * 2 * i) / radii.length;
    return [50 + radius * Math.sin(angle), 50 - radius * Math.cos(angle)] as const;
  });
  const mid = (a: readonly [number, number], b: readonly [number, number]) =>
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
  const start = mid(points[points.length - 1], points[0]);
  let d = `M${start[0].toFixed(1)} ${start[1].toFixed(1)}`;
  points.forEach((point, i) => {
    const end = mid(point, points[(i + 1) % points.length]);
    d += ` Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}`;
  });
  return `${d} Z`;
}

const ROCK_SHAPES = ROCK_RADII.map(blobPath);

/** Craters (cx, cy, r on the 100x100 box), along the rim, away from the text. */
const CRATERS = [
  [24, 22, 6],
  [78, 30, 4.5],
  [20, 70, 4],
  [74, 76, 7],
  [50, 88, 3.5],
] as const;

const ROCK_TONES = {
  falling: { fill: "fill-answer-d", text: "text-on-answer" },
  destroyed: { fill: "fill-success", text: "text-on-success" },
  crashed: { fill: "fill-danger", text: "text-on-danger" },
} as const;

/**
 * A falling asteroid, carrying its question. On fire while it falls; once the
 * verdict is in, green (destroyed, with an explosion) or red (it got
 * through). The targeted one wears a dashed ring. Its height comes from
 * `--asteroid-progress` and its lane from `left` (see globals.css).
 */
function Rock({
  rockRef,
  prompt,
  shape,
  lane,
  progress,
  state,
  targeted,
}: {
  rockRef: (element: HTMLDivElement | null) => void;
  prompt: string;
  shape: number;
  lane: number;
  progress: number;
  state: keyof typeof ROCK_TONES;
  targeted: boolean;
}) {
  const tone = ROCK_TONES[state];
  const clipId = useId();
  return (
    <div
      ref={rockRef}
      className={`asteroid absolute flex -translate-x-1/2 items-center justify-center p-[calc(var(--asteroid-size)*0.17)] text-center font-bold leading-tight ${tone.text}`}
      style={{ left: `${lane}%`, "--asteroid-progress": progress } as CSSProperties}
    >
      {state === "falling" ? <Flames /> : null}
      {state === "destroyed" ? <Burst tone="success" debris /> : null}
      {targeted ? (
        <span
          aria-hidden="true"
          className="absolute -inset-2 rounded-full border-[3px] border-dashed border-accent"
        />
      ) : null}
      <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <defs>
          <clipPath id={clipId}>
            <path d={ROCK_SHAPES[shape]} />
          </clipPath>
        </defs>
        <path d={ROCK_SHAPES[shape]} className={`${tone.fill} transition-[fill] duration-150`} />
        <g clipPath={`url(#${clipId})`}>
          {/* Shadowed lower right and lit upper left: two flat tones give the rock its volume. */}
          <circle cx="66" cy="68" r="46" className="fill-background opacity-25" />
          <circle cx="30" cy="26" r="16" className="fill-foreground opacity-15" />
          {state === "falling"
            ? CRATERS.map(([cx, cy, r]) => (
                <circle
                  key={`${cx}-${cy}`}
                  cx={cx}
                  cy={cy}
                  r={r}
                  className="fill-background opacity-30"
                />
              ))
            : null}
        </g>
      </svg>
      <span className="asteroid-prompt relative line-clamp-4 break-words">{prompt}</span>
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
      className="asteroid-flame absolute bottom-[88%] left-1/2 h-[45%] w-[45%] -translate-x-1/2"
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
      <svg aria-hidden="true" viewBox="0 0 100 100" className={`${className} absolute size-[160%]`}>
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

/** The laser beam, from the cannon tip to the targeted asteroid: a glow around a bright core. */
function Laser({ shot }: { shot: Shot }) {
  const { from, to } = shot;
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${shot.width} ${shot.height}`}
      className="asteroid-laser pointer-events-none absolute inset-0 size-full"
    >
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        strokeWidth={14}
        strokeLinecap="round"
        className="stroke-accent opacity-30"
      />
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        strokeWidth={5}
        strokeLinecap="round"
        className="stroke-accent"
      />
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        strokeWidth={2}
        strokeLinecap="round"
        className="stroke-foreground"
      />
    </svg>
  );
}

/**
 * The student's base at the bottom of the play area: a planet edge with two
 * domes and the cannon in the middle, which flashes when it fires.
 */
function Base({
  firing,
  cannonRef,
}: {
  firing: boolean;
  cannonRef: RefObject<HTMLSpanElement | null>;
}) {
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
        <span ref={cannonRef} className="h-5 w-3 rounded-t-sm bg-foreground" />
        <span className="h-7 w-16 rounded-t-full bg-primary-strong" />
      </div>
    </div>
  );
}
