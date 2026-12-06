"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

import { LiveLeaderboard } from "@/components/leaderboard/live-leaderboard";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DifficultyPicker } from "@/components/ui/difficulty-picker";
import { Field, Input } from "@/components/ui/input";
import { PageHeader } from "@/components/layout/page-header";
import { GAMES } from "@/games/registry";
import type { GameId } from "@/lib/config/game";
import { NICKNAME_MAX_LENGTH } from "@/lib/config/play";
import { ApiClientError, joinCourse } from "@/lib/play/api-client";

import { GameIcon } from "./game-visual";
import { useLevels } from "./use-levels";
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
 * otherwise the mini-games side by side, the lessons and the mistakes review,
 * and the live leaderboard next to them. The lessons are open before joining too.
 */
export function CourseHome({
  shareCode,
  courseId,
  title,
  lessonCount,
  availableGameIds,
}: CourseHomeProps) {
  const { player, save, clear } = usePlayer(shareCode);
  const [levels, setLevels] = useLevels(shareCode);

  if (player === undefined) {
    return <p className="text-muted-foreground">Chargement…</p>;
  }

  if (player === null) {
    return (
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
        <div className="flex flex-col gap-8">
          <PageHeader
            eyebrow="Cours"
            title={title}
            description="Choisis un pseudo pour jouer et apparaître dans le classement de la classe. Pas besoin de compte."
          />
          {lessonCount > 0 ? (
            <StudyLink
              href={`/c/${shareCode}/cours`}
              title="Lire le cours"
              text={`${lessonCount} notion${lessonCount > 1 ? "s" : ""} à revoir avant de jouer`}
              icon="book"
            />
          ) : null}
          <section aria-labelledby="games-preview-title" className="flex flex-col gap-3">
            <h2 id="games-preview-title" className="font-display text-xl font-semibold">
              Au programme
            </h2>
            <ul className="flex flex-col gap-3">
              {GAMES.filter((game) => availableGameIds.includes(game.id)).map((game) => (
                <li key={game.id} className="flex items-center gap-4">
                  <GameIcon gameId={game.id} className="size-11" />
                  <div>
                    <p className="font-bold">{game.name}</p>
                    <p className="text-muted-foreground">{game.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <JoinForm shareCode={shareCode} onJoined={save} />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Cours"
        title={title}
        actions={
          <div className="flex items-center gap-2 rounded-md border border-border bg-card py-1 pr-1 pl-3">
            <span className="text-sm text-muted-foreground">
              Pseudo : <span className="font-bold text-foreground">{player.nickname}</span>
            </span>
            <Button variant="ghost" onClick={clear} className="min-h-9 px-2 text-sm">
              Changer
            </Button>
          </div>
        }
      />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-labelledby="games-title" className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="games-title" className="font-display text-2xl font-semibold">
              Choisis un mini-jeu
            </h2>
            {levels ? (
              <DifficultyPicker legend="Niveau des questions" value={levels} onChange={setLevels} />
            ) : null}
          </div>
          <GameList shareCode={shareCode} availableGameIds={availableGameIds} />
          <h2 className="mt-4 font-display text-2xl font-semibold">Réviser</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {lessonCount > 0 ? (
              <StudyLink
                href={`/c/${shareCode}/cours`}
                title="Lire le cours"
                text={`${lessonCount} notion${lessonCount > 1 ? "s" : ""}`}
                icon="book"
              />
            ) : null}
            <StudyLink
              href={`/c/${shareCode}/reviser`}
              title="Réviser mes erreurs"
              text="Rejoue les questions que tu as ratées"
              icon="retry"
            />
          </div>
        </section>
        <aside className="flex flex-col gap-3 lg:sticky lg:top-6">
          <Card className="flex flex-col gap-4">
            <LiveLeaderboard
              courseId={courseId}
              highlightPlayerId={player.playerId}
              gameIds={availableGameIds}
            />
          </Card>
          <Link
            href={`/c/${shareCode}/classement`}
            className={buttonClasses({ variant: "secondary", fullWidth: true })}
          >
            Classement plein écran
          </Link>
        </aside>
      </div>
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
    <Card className="flex flex-col gap-4 lg:p-8">
      <h2 className="font-display text-2xl font-semibold">Rejoindre le cours</h2>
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
    <ul className="grid gap-4 md:grid-cols-3">
      {games.map((game) => (
        <li key={game.id} className="flex">
          <Link
            href={`/c/${shareCode}/jouer/${game.id}`}
            className="group flex w-full items-center gap-4 rounded-md border border-border bg-card p-4 transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:flex-col md:items-stretch md:p-5"
          >
            <GameIcon gameId={game.id} className="size-12 md:size-14" />
            <span className="flex flex-1 flex-col gap-1">
              <span className="font-display text-xl font-semibold">{game.name}</span>
              <span className="text-muted-foreground">{game.description}</span>
            </span>
            {/* Phones: the whole row is the link, a chevron says so. Wider: an explicit button. */}
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-6 shrink-0 text-primary md:hidden"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
            <span className="hidden min-h-11 items-center justify-center rounded-md bg-primary px-4 font-bold text-on-primary transition-colors duration-150 group-hover:bg-primary-strong md:inline-flex">
              Jouer
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const STUDY_ICONS = {
  book: [
    "M12 7v14",
    "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
  ],
  retry: ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5"],
} as const;

/** Row link to a study page (lessons, mistakes review): icon, title, one line. */
function StudyLink({
  href,
  title,
  text,
  icon,
}: {
  href: string;
  title: string;
  text: string;
  icon: keyof typeof STUDY_ICONS;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 rounded-md border border-border bg-card p-4 transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-md bg-primary-soft text-primary-strong"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {STUDY_ICONS[icon].map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="font-bold">{title}</span>
        <span className="text-muted-foreground">{text}</span>
      </span>
    </Link>
  );
}
