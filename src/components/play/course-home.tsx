"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

import { LiveLeaderboard } from "@/components/leaderboard/live-leaderboard";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { GAMES } from "@/games/registry";
import type { GameId } from "@/lib/config/game";
import { NICKNAME_MAX_LENGTH } from "@/lib/config/play";
import { ApiClientError, joinCourse } from "@/lib/play/api-client";

import { usePlayer } from "./use-player";

/** Props of {@link CourseHome}. */
export interface CourseHomeProps {
  shareCode: string;
  courseId: string;
  title: string;
  /** Lessons of the course; the course menu link shows only when there is one. */
  lessonCount: number;
  /** Mini-games the course can offer, in registry order. */
  availableGameIds: readonly GameId[];
}

/**
 * Student home of a course: nickname form when nobody joined on this device,
 * otherwise the list of mini-games, the mistakes review and the leaderboard.
 * The course menu (lessons) is open before joining too.
 */
export function CourseHome({
  shareCode,
  courseId,
  title,
  lessonCount,
  availableGameIds,
}: CourseHomeProps) {
  const { player, save, clear } = usePlayer(shareCode);

  return (
    <>
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">Cours</p>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      </header>

      {lessonCount > 0 ? (
        <Link
          href={`/c/${shareCode}/cours`}
          className={buttonClasses({ variant: "secondary", size: "lg", fullWidth: true })}
        >
          📖 Le cours ({lessonCount} notion{lessonCount > 1 ? "s" : ""})
        </Link>
      ) : null}

      {player === undefined ? (
        <p className="text-muted-foreground">Chargement…</p>
      ) : player === null ? (
        <JoinForm shareCode={shareCode} onJoined={save} />
      ) : (
        <>
          <h2 className="text-xl font-semibold">Salut {player.nickname} !</h2>
          <GameList shareCode={shareCode} availableGameIds={availableGameIds} />
          <Link
            href={`/c/${shareCode}/reviser`}
            className={buttonClasses({ variant: "secondary", size: "lg", fullWidth: true })}
          >
            Réviser mes erreurs
          </Link>
          <Link
            href={`/c/${shareCode}/classement`}
            className={buttonClasses({ variant: "secondary", size: "lg", fullWidth: true })}
          >
            Voir le classement
          </Link>
          <LiveLeaderboard courseId={courseId} highlightPlayerId={player.playerId} />
          <Button variant="ghost" onClick={clear}>
            Changer de pseudo
          </Button>
        </>
      )}
    </>
  );
}

function JoinForm({
  shareCode,
  onJoined,
}: {
  shareCode: string;
  onJoined: (player: Awaited<ReturnType<typeof joinCourse>>) => void;
}) {
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      onJoined(await joinCourse(shareCode, nickname.trim()));
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Une erreur est survenue. Réessaie.");
      setPending(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Ton pseudo" htmlFor="nickname" hint="Il apparaît dans le classement.">
          <Input
            id="nickname"
            required
            autoComplete="nickname"
            maxLength={NICKNAME_MAX_LENGTH}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
          />
        </Field>
        {error ? (
          <p role="alert" className="text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" fullWidth disabled={pending || !nickname.trim()}>
          {pending ? "Connexion…" : "Rejoindre"}
        </Button>
      </form>
    </Card>
  );
}

function GameList({
  shareCode,
  availableGameIds,
}: {
  shareCode: string;
  availableGameIds: readonly GameId[];
}) {
  const games = GAMES.filter((game) => availableGameIds.includes(game.id));
  if (games.length === 0) {
    return <p className="text-muted-foreground">Aucun jeu disponible pour le moment.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {games.map((game) => (
        <li key={game.id}>
          <Card className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-semibold">{game.name}</h3>
              <p className="text-muted-foreground">{game.description}</p>
            </div>
            <Link
              href={`/c/${shareCode}/jouer/${game.id}`}
              className={buttonClasses({ size: "lg", fullWidth: true })}
            >
              Jouer
            </Link>
          </Card>
        </li>
      ))}
    </ul>
  );
}
