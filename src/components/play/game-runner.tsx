"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { LiveLeaderboard } from "@/components/leaderboard/live-leaderboard";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LessonSheet } from "@/components/lessons/lesson-sheet";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getGame } from "@/games/registry";
import { isGameId, RETRY_GAME_IDS, REVIEW_GAME_ID } from "@/lib/config/game";
import type { GameSummary } from "@/lib/game/contract";
import { gameTiming } from "@/lib/game/timing";
import type { AnswerResult, AnswerSubmission, TypedAttempt } from "@/lib/game/types";
import { collectLessonsToReview } from "@/lib/lessons/review";
import type { Lesson } from "@/lib/lessons/types";
import { ApiClientError, startRun, submitAnswer, tryAnswer } from "@/lib/play/api-client";
import type { StartRunResponse } from "@/lib/play/client-types";
import { useRouter } from "next/navigation";

import { GameIcon } from "./game-visual";
import { ReviewGame } from "./review-game";
import { useLevels } from "./use-levels";
import { usePlayer } from "./use-player";

/** Props of {@link GameRunner}. */
export interface GameRunnerProps {
  shareCode: string;
  /** A mini-game id, or `REVIEW_GAME_ID` to replay the student's mistakes. */
  gameId: string;
  courseId: string;
  courseTitle: string;
}

type RunState =
  | { phase: "loading" }
  | { phase: "error"; message: string; canRetry: boolean }
  | { phase: "playing"; run: StartRunResponse }
  | { phase: "done"; points: number; toReview: Lesson[]; hadMistakes: boolean };

/**
 * Game engine of the student side: starts a run on the server, renders the
 * mini-game with the contract props, forwards answers and shows the end
 * screen, with the lessons to review after the mistakes of the run. Everything
 * sits in the game frame: top bar, play area and the game's live leaderboard.
 */
export function GameRunner({ shareCode, gameId, courseId, courseTitle }: GameRunnerProps) {
  const router = useRouter();
  const { player, clear } = usePlayer(shareCode);
  // Levels picked on the course page; a review replays every mistake whatever they are.
  const [levels] = useLevels(shareCode);
  const [state, setState] = useState<RunState>({ phase: "loading" });
  const [attempt, setAttempt] = useState(0);
  const runIdRef = useRef<string | null>(null);
  // Verdicts of the current run, read by the end screen; the games keep their own state.
  const verdictsRef = useRef<AnswerResult[]>([]);
  const review = gameId === REVIEW_GAME_ID;
  const isRetryGame = (RETRY_GAME_IDS as readonly string[]).includes(gameId);

  const handleError = useCallback(
    (error: unknown) => {
      if (error instanceof ApiClientError && error.status === 401) {
        // The server no longer knows this player: ask for a nickname again.
        clear();
        return;
      }
      setState({
        phase: "error",
        message: error instanceof ApiClientError ? error.message : "Une erreur est survenue.",
        // 409: nothing to play (no question, no mistake left); retrying changes nothing.
        canRetry: !(error instanceof ApiClientError && error.status === 409),
      });
    },
    [clear],
  );

  useEffect(() => {
    if (player === null) router.replace(`/c/${shareCode}`);
  }, [player, router, shareCode]);

  useEffect(() => {
    if (!player || !levels) return;
    let cancelled = false;
    // Starting a run is an external request, so the loading state is reset first.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ phase: "loading" });
    startRun(player, gameId, review ? undefined : levels)
      .then((run) => {
        if (cancelled) return;
        runIdRef.current = run.runId;
        verdictsRef.current = [];
        setState({ phase: "playing", run });
      })
      .catch((error: unknown) => {
        if (!cancelled) handleError(error);
      });
    return () => {
      cancelled = true;
    };
    // `player` identity is stable once loaded; `attempt` triggers a replay.
  }, [player, levels, review, gameId, attempt, handleError]);

  const submit = useCallback(
    (answer: AnswerSubmission) => {
      if (!player || !runIdRef.current) return Promise.reject(new Error("No active run"));
      return submitAnswer(player, runIdRef.current, answer).then(
        (result) => {
          verdictsRef.current.push(result);
          return result;
        },
        (error: unknown) => {
          if (error instanceof ApiClientError && error.status === 401) clear();
          throw error;
        },
      );
    },
    [player, clear],
  );

  // A retry: only a right answer is recorded, so only it joins the verdicts of the run.
  const tryTyped = useCallback(
    (answer: TypedAttempt) => {
      if (!player || !runIdRef.current) return Promise.reject(new Error("No active run"));
      return tryAnswer(player, runIdRef.current, answer).then(
        (result) => {
          if (result) verdictsRef.current.push(result);
          return result;
        },
        (error: unknown) => {
          if (error instanceof ApiClientError && error.status === 401) clear();
          throw error;
        },
      );
    },
    [player, clear],
  );

  const GameComponent = review ? ReviewGame : getGame(gameId)?.component;
  const shell = {
    shareCode,
    courseId,
    courseTitle,
    gameId,
    gameName: review ? "Réviser mes erreurs" : (getGame(gameId)?.name ?? "Mini-jeu"),
    playerId: player?.playerId,
  };

  if (!GameComponent) {
    return (
      <GameShell {...shell}>
        <p role="alert">Ce jeu n&apos;est pas disponible.</p>
      </GameShell>
    );
  }

  if (!player || state.phase === "loading") {
    return (
      <GameShell {...shell}>
        <p className="text-muted-foreground">Préparation de la partie…</p>
      </GameShell>
    );
  }

  if (state.phase === "error") {
    return (
      <GameShell {...shell}>
        <Card className="flex flex-col gap-4">
          <p role="alert" className="text-danger">
            {state.message}
          </p>
          <div className="flex flex-wrap gap-3">
            {state.canRetry ? (
              <Button size="lg" onClick={() => setAttempt((n) => n + 1)}>
                Réessayer
              </Button>
            ) : null}
            <Link
              href={`/c/${shareCode}`}
              className={buttonClasses({ variant: "secondary", size: "lg" })}
            >
              Retour au cours
            </Link>
          </div>
        </Card>
      </GameShell>
    );
  }

  if (state.phase === "done") {
    return (
      // The leaderboard is the point of the end screen: shown on phones too.
      <GameShell {...shell} boardOnPhones>
        <Card className="flex flex-col items-center gap-6 py-10 text-center lg:py-12">
          <GameIcon gameId={gameId} className="size-16" />
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-2xl font-semibold">
              {review ? "Révision terminée !" : "Partie terminée !"}
            </h1>
            {review ? null : (
              <p className="font-display text-6xl font-bold tabular-nums text-primary">
                {state.points}
                <span className="ml-2 text-2xl text-muted-foreground">pts</span>
              </p>
            )}
          </div>
          <ReviewSummary
            shareCode={shareCode}
            lessons={state.toReview}
            // A review run already offers to go on with the remaining mistakes.
            showReviewLink={state.hadMistakes && !review}
          />
          <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              fullWidth
              onClick={() => {
                setState({ phase: "loading" });
                setAttempt((n) => n + 1);
              }}
            >
              {review ? "Revoir mes erreurs restantes" : "Rejouer"}
            </Button>
            <Link
              href={`/c/${shareCode}`}
              className={buttonClasses({ variant: "secondary", size: "lg", fullWidth: true })}
            >
              {review ? "Retour au cours" : "Changer de jeu"}
            </Link>
          </div>
        </Card>
      </GameShell>
    );
  }

  return (
    <GameShell {...shell}>
      {/* Light padding: the game itself gets as much of the screen as possible. */}
      <Card className="p-3 sm:p-5">
        <GameComponent
          key={state.run.runId}
          questions={state.run.questions}
          submitAnswer={submit}
          tryAnswer={isRetryGame ? tryTyped : undefined}
          timing={gameTiming(state.run.speed)}
          crossword={state.run.crossword}
          onFinish={(summary: GameSummary) =>
            setState({
              phase: "done",
              points: summary.points,
              toReview: collectLessonsToReview(verdictsRef.current),
              hadMistakes: verdictsRef.current.some((verdict) => !verdict.correct),
            })
          }
        />
      </Card>
    </GameShell>
  );
}

/**
 * End-of-run box: the lessons of the questions missed in the run, and the way
 * into "Réviser mes erreurs". Each lesson opens in a sheet over the end
 * screen rather than on its own page: the end screen only lives in memory, so
 * leaving it would lose the results and going back would start a new run.
 */
function ReviewSummary({
  shareCode,
  lessons,
  showReviewLink,
}: {
  shareCode: string;
  lessons: Lesson[];
  showReviewLink: boolean;
}) {
  if (lessons.length === 0 && !showReviewLink) return null;
  return (
    <div className="flex w-full max-w-md flex-col gap-3 rounded-md bg-muted p-4 text-left">
      {lessons.length > 0 ? (
        <>
          <h2 className="font-bold">À revoir</h2>
          <ul className="flex flex-col gap-2">
            {lessons.map((lesson) => (
              <li key={lesson.id}>
                <LessonSheet
                  lesson={lesson}
                  label={lesson.title}
                  buttonStyle={{ variant: "secondary", fullWidth: true }}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {showReviewLink ? (
        <Link
          href={`/c/${shareCode}/reviser`}
          className={buttonClasses({ variant: "secondary", fullWidth: true })}
        >
          Réviser mes erreurs
        </Link>
      ) : null}
    </div>
  );
}

/** Props of {@link GameShell}. */
interface GameShellProps {
  shareCode: string;
  courseId: string;
  courseTitle: string;
  /** A mini-game id, or `REVIEW_GAME_ID`. */
  gameId: string;
  gameName: string;
  playerId?: string;
  /** Show the leaderboard on narrow screens too (it sits under the game). */
  boardOnPhones?: boolean;
  children: ReactNode;
}

/**
 * Frame of a run: a top bar to leave and to know what is being played, the
 * game itself, and the game's live leaderboard beside it on wide screens.
 * A review has no leaderboard (it scores nothing), so it gets the whole width.
 */
function GameShell({
  shareCode,
  courseId,
  courseTitle,
  gameId,
  gameName,
  playerId,
  boardOnPhones = false,
  children,
}: GameShellProps) {
  const board = isGameId(gameId);
  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-border bg-card">
        <div
          className={`mx-auto flex h-16 w-full items-center gap-3 px-4 sm:px-6 lg:px-8 ${board ? "max-w-[96rem]" : "max-w-5xl"}`}
        >
          <Link
            href={`/c/${shareCode}`}
            className={buttonClasses({ variant: "ghost" })}
            aria-label={`Quitter et revenir au cours ${courseTitle}`}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            <span className="hidden sm:inline">Quitter</span>
          </Link>
          <GameIcon gameId={gameId} className="size-9" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg leading-6 font-semibold">{gameName}</p>
            <p className="truncate text-sm text-muted-foreground">{courseTitle}</p>
          </div>
          <ThemeToggle />
        </div>
      </div>
      <main
        className={`mx-auto grid w-full flex-1 grid-cols-1 items-start gap-4 px-2 py-3 sm:px-4 sm:py-4 lg:gap-6 lg:px-6 ${
          board ? "max-w-[96rem] lg:grid-cols-[minmax(0,1fr)_20rem]" : "max-w-5xl"
        }`}
      >
        <div className="min-w-0">{children}</div>
        {board ? (
          <aside className={boardOnPhones ? "" : "hidden lg:block"}>
            <Card>
              <LiveLeaderboard courseId={courseId} gameId={gameId} highlightPlayerId={playerId} />
            </Card>
          </aside>
        ) : null}
      </main>
    </div>
  );
}
