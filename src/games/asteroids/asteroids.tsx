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
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ASTEROID_CHECK_DELAY_MS,
  ASTEROID_EXPLOSION_MS,
  ASTEROID_FALL_DURATION_MS,
  ASTEROID_MAX_ON_SCREEN,
  ASTEROID_SPAWN_SHARE,
  ASTEROID_TICK_MS,
  ASTEROID_UNTIMED_STOP,
} from "@/lib/config/game";
import type { GameProps } from "@/lib/game/contract";
import type { AnswerResult, PublicQuestion } from "@/lib/game/types";

import {
  ASTEROID_LANES,
  advanceWave,
  asteroidProgress,
  isSubmittableNumber,
  isWaveOver,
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
 * What happened to an asteroid that is no longer falling freely. A shot one
 * stays where it was hit (`pending`) until the server's verdict; then it
 * explodes (`destroyed`), turns red (`crashed`), or it reached the base
 * (`landed`). It leaves the field `ASTEROID_EXPLOSION_MS` after the verdict.
 */
interface Resolution {
  kind: "pending" | "destroyed" | "crashed" | "landed";
  /** Game clock when the state began. */
  atMs: number;
  /** Height where the asteroid stays, from 0 (top) to 1 (base). */
  progress: number;
}

/** Outcome of one question, kept for the summary at the end of the run. */
interface Verdict {
  questionIndex: number;
  typed: string;
  timedOut: boolean;
  /** The server's verdict; absent when the answer could not be sent. */
  result?: AnswerResult;
}

/** A laser shot from the cannon tip to the target, in pixels of the play area. */
interface Shot {
  width: number;
  height: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

/** A short, non-blocking line under the answer field after each shot or impact. */
interface Flash {
  id: number;
  tone: "success" | "danger";
  text: string;
}

/**
 * Astéroïdes: round asteroids carrying the questions fall toward the base,
 * up to `ASTEROID_MAX_ON_SCREEN` at a time in separate lanes. The cannon
 * always aims at the lowest one, whose question is repeated above the answer
 * field; the student types the number to destroy it. The game never stops:
 * each verdict is a short line, and the explanations all come in a summary
 * at the end of the run. Answers are graded by the server; the game only
 * learns the right one from the verdict. An asteroid that lands is a miss,
 * sent as a timeout (ADR 0013).
 */
export function Asteroids({ questions, submitAnswer, tryAnswer, onFinish, timing }: GameProps) {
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
  const [resolutions, setResolutionsState] = useState<Record<number, Resolution>>({});
  // Mirrors of the state for the timer and the answer callbacks, which run outside render.
  const waveRef = useRef(wave);
  const resolutionsRef = useRef(resolutions);
  // One verdict per question, the recorded one winning over a failed send.
  const [verdictsByQuestion, setVerdicts] = useState<Record<number, Verdict>>({});
  const verdicts = Object.values(verdictsByQuestion);
  // Spellings already tried on each asteroid (`<question index>:<text>`), and the pending
  // automatic check while the student is still typing.
  const tried = useRef(new Set<string>());
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [shots, setShots] = useState<Record<number, Shot>>({});
  const [score, setScore] = useState(0);
  const [text, setText] = useState("");
  const [flash, setFlash] = useState<Flash | null>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const cannonRef = useRef<HTMLSpanElement>(null);
  const rockRefs = useRef(new Map<number, HTMLDivElement>());

  // Over once every asteroid has come down and every answer has its verdict.
  const over = isWaveOver(wave, questions.length) && verdicts.length >= questions.length;

  function setWave(next: Wave) {
    waveRef.current = next;
    setWaveState(next);
  }

  function setResolution(questionIndex: number, resolution: Resolution) {
    const next = { ...resolutionsRef.current, [questionIndex]: resolution };
    resolutionsRef.current = next;
    setResolutionsState(next);
  }

  function fallProgress(asteroid: WaveAsteroid, clockMs: number): number {
    const progress = asteroidProgress(clockMs - asteroid.spawnedAtMs, paceMs);
    return fallMs === null ? Math.min(ASTEROID_UNTIMED_STOP, progress) : progress;
  }

  function progressOf(asteroid: WaveAsteroid): number {
    return resolutions[asteroid.questionIndex]?.progress ?? fallProgress(asteroid, wave.clockMs);
  }

  /** Keeps a verdict for the summary and shows its short line. */
  function record(verdict: Verdict, line: Flash["text"], tone: Flash["tone"]) {
    setVerdicts((previous) => {
      const existing = previous[verdict.questionIndex];
      if (existing?.result && !verdict.result) return previous;
      return { ...previous, [verdict.questionIndex]: verdict };
    });
    setFlash({ id: verdict.questionIndex, tone, text: line });
    if (verdict.result) {
      const runPoints = verdict.result.runPoints;
      // Verdicts may come back out of order: the run total only grows.
      setScore((previous) => Math.max(previous, runPoints));
    }
  }

  /** A landed asteroid is sent as a timeout: the server records the miss (ADR 0013). */
  function sendTimeout(asteroid: WaveAsteroid) {
    const question = questions[asteroid.questionIndex];
    const base = { questionIndex: asteroid.questionIndex, typed: "", timedOut: true };
    submitAnswer({ questionId: question.id, elapsedMs: paceMs, timedOut: true }).then(
      (result) =>
        record(
          { ...base, result },
          `Touché ! C'était ${question.choices[result.correctIndex]}.`,
          "danger",
        ),
      () => record(base, "Touché ! Réponse non enregistrée.", "danger"),
    );
  }

  // The game clock runs until the end of the run; a slow tick (tab in the background)
  // counts at most a few ticks, so nothing jumps to the base on return. Each tick lands
  // the asteroids that reached the base and clears those whose explosion is over.
  useEffect(() => {
    if (over) return;
    let last = now();
    const timer = setInterval(() => {
      const current = now();
      const delta = Math.min(current - last, ASTEROID_TICK_MS * 4);
      last = current;
      const advanced = advanceWave(waveRef.current, delta, rules);
      const clockMs = advanced.clockMs;
      for (const asteroid of advanced.asteroids) {
        if (resolutionsRef.current[asteroid.questionIndex] || fallMs === null) continue;
        if (fallProgress(asteroid, clockMs) >= 1) {
          setResolution(asteroid.questionIndex, { kind: "landed", atMs: clockMs, progress: 1 });
          sendTimeout(asteroid);
        }
      }
      setWave({
        ...advanced,
        asteroids: advanced.asteroids.filter((asteroid) => {
          const resolution = resolutionsRef.current[asteroid.questionIndex];
          return (
            !resolution ||
            resolution.kind === "pending" ||
            clockMs - resolution.atMs < ASTEROID_EXPLOSION_MS
          );
        }),
      });
    }, ASTEROID_TICK_MS);
    return () => clearInterval(timer);
    // The rules, the fall time and the callbacks only change with the run, which remounts the game.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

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

  // The cannon aims at the lowest asteroid still falling: they all fall at the same
  // speed, so it is the first one in arrival order without a resolution.
  const target = wave.asteroids.find((asteroid) => !resolutions[asteroid.questionIndex]);

  /**
   * Tries the typed number on the lowest falling asteroid. With retries
   * (ADR 0020) a wrong number does nothing and stays in the field to be
   * corrected; a right one destroys the asteroid and empties the field. Each
   * spelling is tried once per asteroid. Without retries (an engine that does
   * not offer `tryAnswer`), the number is a single shot, right or wrong.
   */
  function shoot(typed: string) {
    const target = waveRef.current.asteroids.find(
      (asteroid) => !resolutionsRef.current[asteroid.questionIndex],
    );
    if (!target || !isSubmittableNumber(typed)) return;
    const key = `${target.questionIndex}:${typed}`;
    if (tried.current.has(key)) return;
    tried.current.add(key);
    const question = questions[target.questionIndex];
    const clockMs = waveRef.current.clockMs;
    const answer = {
      questionId: question.id,
      elapsedMs: Math.round(clockMs - target.spawnedAtMs),
      typed,
    };
    const base = { questionIndex: target.questionIndex, typed, timedOut: false };
    const hit = (result: AnswerResult) => {
      const shot = aim(target);
      if (shot) setShots((previous) => ({ ...previous, [target.questionIndex]: shot }));
      const atMs = waveRef.current.clockMs;
      setResolution(target.questionIndex, {
        kind: result.correct ? "destroyed" : "crashed",
        atMs,
        progress: fallProgress(target, atMs),
      });
      record(
        { ...base, result },
        result.correct
          ? `Détruit ! +${result.points} pts`
          : `Raté ! C'était ${question.choices[result.correctIndex]}.`,
        result.correct ? "success" : "danger",
      );
    };
    const failed = (error: unknown) => {
      tried.current.delete(key);
      // Landed meanwhile: its own line already says so, the refusal adds nothing.
      if (resolutionsRef.current[target.questionIndex]) return;
      setFlash({
        id: target.questionIndex,
        tone: "danger",
        text: error instanceof Error ? error.message : "Réponse non envoyée.",
      });
    };

    if (!tryAnswer) {
      setText("");
      submitAnswer(answer).then(hit, failed);
      return;
    }
    tryAnswer(answer).then((result) => {
      if (!result) return;
      // Right: the field empties, unless the student already typed something else.
      setText((current) => (current.trim() === typed ? "" : current));
      // It may have landed while the answer travelled: the verdict still counts.
      if (resolutionsRef.current[target.questionIndex]) {
        record({ ...base, result }, `Détruit ! +${result.points} pts`, "success");
        return;
      }
      hit(result);
    }, failed);
  }

  /** Field changes: the number is tried by itself once the student pauses typing. */
  function onType(value: string) {
    const next = sanitizeNumberInput(value);
    setText(next);
    if (checkTimer.current) clearTimeout(checkTimer.current);
    if (!isSubmittableNumber(next)) return;
    checkTimer.current = setTimeout(() => shoot(next.trim()), ASTEROID_CHECK_DELAY_MS);
  }

  /** "Tirer" or Enter: tries the number at once. */
  function fire(event: FormEvent) {
    event.preventDefault();
    if (checkTimer.current) clearTimeout(checkTimer.current);
    shoot(text.trim());
  }

  // No automatic check left behind when the game goes away.
  useEffect(
    () => () => {
      if (checkTimer.current) clearTimeout(checkTimer.current);
    },
    [],
  );

  if (over) {
    return (
      <RunSummary
        questions={questions}
        verdicts={verdicts}
        score={score}
        onFinish={() => onFinish({ points: score })}
      />
    );
  }

  const resolvedCount = verdicts.length;
  const targetQuestion = target ? questions[target.questionIndex] : null;
  const targetRemainingMs =
    fallMs === null || !target ? 0 : (1 - fallProgress(target, wave.clockMs)) * fallMs;
  const landing = Object.values(resolutions).find(
    (resolution) =>
      resolution.kind === "landed" && wave.clockMs - resolution.atMs < ASTEROID_EXPLOSION_MS,
  );
  const cssVars = { "--asteroid-tick-ms": `${ASTEROID_TICK_MS}ms` } as CSSProperties;

  return (
    <section className="flex flex-col gap-4" style={cssVars}>
      <header className="flex items-center justify-between gap-3">
        <span className="font-medium">
          Astéroïdes {resolvedCount}/{questions.length}
        </span>
        <span className="font-display text-xl font-semibold tabular-nums text-primary">
          {score} pts
        </span>
      </header>

      {/* Space is always dark, whatever the site theme: the subtree uses the dark tokens. */}
      <div
        ref={fieldRef}
        data-theme="dark"
        className={`asteroid-field relative h-[60dvh] min-h-96 overflow-hidden rounded-md bg-background text-foreground ${landing ? "asteroid-shake" : ""}`}
      >
        <SpaceBackdrop />
        {wave.asteroids.map((asteroid) => {
          const resolution = resolutions[asteroid.questionIndex];
          const state =
            resolution?.kind === "destroyed"
              ? "destroyed"
              : resolution?.kind === "crashed" || resolution?.kind === "landed"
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
              targeted={asteroid === target}
            />
          );
        })}
        {wave.asteroids.map((asteroid) => {
          const kind = resolutions[asteroid.questionIndex]?.kind;
          const shot = shots[asteroid.questionIndex];
          return shot && (kind === "pending" || kind === "destroyed") ? (
            <Laser key={`laser-${asteroid.questionIndex}`} shot={shot} />
          ) : null;
        })}
        <Base
          firing={wave.asteroids.some(
            (asteroid) => resolutions[asteroid.questionIndex]?.kind === "pending",
          )}
          cannonRef={cannonRef}
        />
        {wave.asteroids.map((asteroid) =>
          resolutions[asteroid.questionIndex]?.kind === "landed" ? (
            <div
              key={`impact-${asteroid.questionIndex}`}
              className="absolute inset-0"
              style={{ transform: `translateX(${ASTEROID_LANES[asteroid.lane] - 50}%)` }}
              aria-hidden="true"
            >
              <Burst tone="danger" className="asteroid-impact" />
            </div>
          ) : null,
        )}
      </div>

      {/* The question of the targeted asteroid, readable whatever its size on the rock. */}
      <div className="flex flex-col gap-2 rounded-md border-2 border-accent bg-card p-3 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Cible
          </span>
          {targetQuestion ? <DifficultyBadge difficulty={targetQuestion.difficulty} /> : null}
        </div>
        <p className="font-display text-xl font-bold leading-tight sm:text-2xl" aria-live="polite">
          {targetQuestion ? targetQuestion.prompt : "Prochain astéroïde en approche…"}
        </p>
        {fallMs === null || !target ? null : (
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

      <form onSubmit={fire} className="flex gap-2">
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setText(toggleSign(text))}
          aria-label="Changer le signe"
          className={`${buttonClasses({ variant: "secondary", size: "lg" })} shrink-0 px-4`}
        >
          ±
        </button>
        <Input
          value={text}
          onChange={(event) => onType(event.target.value)}
          inputMode="decimal"
          enterKeyHint="send"
          autoComplete="off"
          autoFocus
          aria-label="Ta réponse (un nombre)"
          placeholder="Ta réponse"
          className="min-h-14 text-xl"
        />
        <Button type="submit" size="lg" disabled={!target || !isSubmittableNumber(text)}>
          Tirer
        </Button>
      </form>

      {/* One short line per verdict: the game goes on, the explanations wait for the end. */}
      <p
        key={flash?.id}
        role="status"
        className={`min-h-7 text-lg font-bold ${flash?.tone === "success" ? "text-success" : "text-danger"}`}
      >
        {flash?.text}
      </p>
    </section>
  );
}

/**
 * End of the run: every question with the student's answer, the right one
 * and the explanation. Mistakes come first, fully explained; right answers
 * keep their explanation one click away.
 */
function RunSummary({
  questions,
  verdicts,
  score,
  onFinish,
}: {
  questions: PublicQuestion[];
  verdicts: Verdict[];
  score: number;
  onFinish: () => void;
}) {
  const ordered = [...verdicts].sort(
    (a, b) =>
      Number(a.result?.correct ?? false) - Number(b.result?.correct ?? false) ||
      a.questionIndex - b.questionIndex,
  );
  const destroyed = verdicts.filter((verdict) => verdict.result?.correct).length;

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-semibold">Vague terminée</h2>
        <p className="text-muted-foreground">
          {destroyed} astéroïde{destroyed > 1 ? "s" : ""} détruit{destroyed > 1 ? "s" : ""} sur{" "}
          {questions.length} · <span className="font-bold text-primary">{score} pts</span>
        </p>
      </header>
      <Button size="lg" fullWidth onClick={onFinish}>
        Terminer
      </Button>
      <ol className="flex flex-col gap-3">
        {ordered.map((verdict) => {
          const question = questions[verdict.questionIndex];
          const result = verdict.result;
          const right = result ? question.choices[result.correctIndex] : null;
          return (
            <li
              key={verdict.questionIndex}
              className="flex flex-col gap-3 rounded-md border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-display text-lg font-semibold leading-tight">
                  {question.prompt}
                </p>
                {result?.correct ? (
                  <Badge tone="success">Détruit</Badge>
                ) : verdict.timedOut ? (
                  <Badge tone="danger">Touché</Badge>
                ) : (
                  <Badge tone="danger">Raté</Badge>
                )}
              </div>
              <p className="text-sm">
                {verdict.timedOut ? "Pas de réponse" : `Ta réponse : ${verdict.typed}`}
                {right && !result?.correct ? (
                  <>
                    {" · "}
                    <span className="font-bold">Bonne réponse : {right}</span>
                  </>
                ) : null}
              </p>
              {result && !result.correct ? (
                <AnswerFeedback result={result} choice={0} choices={[verdict.typed]} />
              ) : null}
              {result?.correct && result.explanation ? (
                <details className="text-sm">
                  <summary className="cursor-pointer font-semibold text-primary">
                    Voir l&apos;explication
                  </summary>
                  <div className="mt-2">
                    <AnswerFeedback result={result} choice={0} choices={[verdict.typed]} />
                  </div>
                </details>
              ) : null}
            </li>
          );
        })}
      </ol>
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
