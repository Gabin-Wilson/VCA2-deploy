"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getGame } from "@/games/registry";
import { REVIEW_GAME_ID } from "@/lib/config/game";
import type { GameSummary } from "@/lib/game/contract";
import type { AnswerResult, AnswerSubmission } from "@/lib/game/types";
import { collectLessonsToReview } from "@/lib/lessons/review";
import type { Lesson } from "@/lib/lessons/types";
import { ApiClientError, startRun, submitAnswer } from "@/lib/play/api-client";
import type { StartRunResponse } from "@/lib/play/client-types";
import { useRouter } from "next/navigation";

import { ReviewGame } from "./review-game";
import { usePlayer } from "./use-player";

/** Props of {@link GameRunner}. */
export interface GameRunnerProps {
  shareCode: string;
  /** A mini-game id, or `REVIEW_GAME_ID` to replay the student's mistakes. */
  gameId: string;
}

type RunState =
  | { phase: "loading" }
  | { phase: "error"; message: string; canRetry: boolean }
  | { phase: "playing"; run: StartRunResponse }
  | { phase: "done"; points: number; toReview: Lesson[]; hadMistakes: boolean };

/**
 * Game engine of the student side: starts a run on the server, renders the
 * mini-game with the contract props, forwards answers and shows the end
 * screen, with the lessons to review after the mistakes of the run.
 */
export function GameRunner({ shareCode, gameId }: GameRunnerProps) {
  const router = useRouter();
  const { player, clear } = usePlayer(shareCode);
  const [state, setState] = useState<RunState>({ phase: "loading" });
  const [attempt, setAttempt] = useState(0);
  const runIdRef = useRef<string | null>(null);
  // Verdicts of the current run, read by the end screen; the games keep their own state.
  const verdictsRef = useRef<AnswerResult[]>([]);
  const review = gameId === REVIEW_GAME_ID;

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
    if (!player) return;
    let cancelled = false;
    // Starting a run is an external request, so the loading state is reset first.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ phase: "loading" });
    startRun(player, gameId)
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
  }, [player, gameId, attempt, handleError]);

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

  const GameComponent = review ? ReviewGame : getGame(gameId)?.component;
  if (!GameComponent) return <p role="alert">Ce jeu n&apos;est pas disponible.</p>;

  if (!player || state.phase === "loading") {
    return <p className="text-muted-foreground">Préparation de la partie…</p>;
  }

  if (state.phase === "error") {
    return (
      <Card className="flex flex-col gap-4">
        <p role="alert" className="text-danger">
          {state.message}
        </p>
        {state.canRetry ? (
          <Button size="lg" onClick={() => setAttempt((n) => n + 1)}>
            Réessayer
          </Button>
        ) : null}
        <Link href={`/c/${shareCode}`} className={buttonClasses({ variant: "secondary" })}>
          Retour
        </Link>
      </Card>
    );
  }

  if (state.phase === "done") {
    return (
      <Card className="flex flex-col gap-4 text-center">
        <h1 className="text-2xl font-semibold">
          {review ? "Révision terminée !" : "Partie terminée !"}
        </h1>
        {review ? null : <p className="text-4xl font-bold text-primary">{state.points} pts</p>}
        <ReviewSummary
          shareCode={shareCode}
          lessons={state.toReview}
          // A review run already offers to go on with the remaining mistakes.
          showReviewLink={state.hadMistakes && !review}
        />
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
          Changer de jeu
        </Link>
        <Link
          href={`/c/${shareCode}/classement`}
          className={buttonClasses({ variant: "secondary", size: "lg", fullWidth: true })}
        >
          Classement
        </Link>
      </Card>
    );
  }

  return (
    <GameComponent
      key={state.run.runId}
      questions={state.run.questions}
      submitAnswer={submit}
      onFinish={(summary: GameSummary) =>
        setState({
          phase: "done",
          points: summary.points,
          toReview: collectLessonsToReview(verdictsRef.current),
          hadMistakes: verdictsRef.current.some((verdict) => !verdict.correct),
        })
      }
    />
  );
}

/**
 * End-of-run box: the lessons of the questions missed in the run, each a link
 * to its page in the course menu, and the way into "Réviser mes erreurs".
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
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/50 p-4 text-left">
      {lessons.length > 0 ? (
        <>
          <h2 className="font-semibold">À revoir</h2>
          <ul className="flex flex-col gap-2">
            {lessons.map((lesson) => (
              <li key={lesson.id}>
                <Link
                  href={`/c/${shareCode}/cours/${lesson.id}`}
                  className="font-medium text-primary underline underline-offset-4"
                >
                  {lesson.title}
                </Link>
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
