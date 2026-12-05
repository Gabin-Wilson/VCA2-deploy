"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getGame } from "@/games/registry";
import type { GameSummary } from "@/lib/game/contract";
import type { AnswerSubmission } from "@/lib/game/types";
import { ApiClientError, startRun, submitAnswer } from "@/lib/play/api-client";
import type { StartRunResponse } from "@/lib/play/client-types";
import { useRouter } from "next/navigation";

import { usePlayer } from "./use-player";

/** Props of {@link GameRunner}. */
export interface GameRunnerProps {
  shareCode: string;
  gameId: string;
}

type RunState =
  | { phase: "loading" }
  | { phase: "error"; message: string }
  | { phase: "playing"; run: StartRunResponse }
  | { phase: "done"; points: number };

/**
 * Game engine of the student side: starts a run on the server, renders the
 * mini-game with the contract props, forwards answers and shows the end screen.
 */
export function GameRunner({ shareCode, gameId }: GameRunnerProps) {
  const router = useRouter();
  const { player, clear } = usePlayer(shareCode);
  const [state, setState] = useState<RunState>({ phase: "loading" });
  const [attempt, setAttempt] = useState(0);
  const runIdRef = useRef<string | null>(null);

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
      return submitAnswer(player, runIdRef.current, answer).catch((error: unknown) => {
        if (error instanceof ApiClientError && error.status === 401) clear();
        throw error;
      });
    },
    [player, clear],
  );

  const game = getGame(gameId);
  if (!game) return <p role="alert">Ce jeu n&apos;est pas disponible.</p>;

  if (!player || state.phase === "loading") {
    return <p className="text-muted-foreground">Préparation de la partie…</p>;
  }

  if (state.phase === "error") {
    return (
      <Card className="flex flex-col gap-4">
        <p role="alert" className="text-danger">
          {state.message}
        </p>
        <Button size="lg" onClick={() => setAttempt((n) => n + 1)}>
          Réessayer
        </Button>
        <Link href={`/c/${shareCode}`} className={buttonClasses({ variant: "secondary" })}>
          Retour
        </Link>
      </Card>
    );
  }

  if (state.phase === "done") {
    return (
      <Card className="flex flex-col gap-4 text-center">
        <h1 className="text-2xl font-semibold">Partie terminée !</h1>
        <p className="text-4xl font-bold text-primary">{state.points} pts</p>
        <Button
          size="lg"
          fullWidth
          onClick={() => {
            setState({ phase: "loading" });
            setAttempt((n) => n + 1);
          }}
        >
          Rejouer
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

  const GameComponent = game.component;
  return (
    <GameComponent
      key={state.run.runId}
      questions={state.run.questions}
      submitAnswer={submit}
      onFinish={(summary: GameSummary) => setState({ phase: "done", points: summary.points })}
    />
  );
}
