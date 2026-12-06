"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";

import { LiveLeaderboard } from "@/components/leaderboard/live-leaderboard";
import { Button, buttonClasses } from "@/components/ui/button";
import { GameIllustration } from "@/components/illustrations/game-illustration";
import { Card } from "@/components/ui/card";
import { DifficultyPicker } from "@/components/ui/difficulty-picker";
import { Field, Input } from "@/components/ui/input";
import { PageHeader } from "@/components/layout/page-header";
import { PAGE_PADDING } from "@/components/layout/spacing";
import { GAMES } from "@/games/registry";
import type { GameId } from "@/lib/config/game";
import { NICKNAME_MAX_LENGTH } from "@/lib/config/play";
import type { LeaderboardSelection } from "@/lib/leaderboard/selection";
import { ApiClientError, joinCourse } from "@/lib/play/api-client";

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
  /** Extra actions of the title block, such as the favorite star (signed-in teacher only). */
  headerActions?: ReactNode;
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
  headerActions,
}: CourseHomeProps) {
  const { player, save, clear } = usePlayer(shareCode);
  const [levels, setLevels] = useLevels(shareCode);
  const [selection, setSelection] = useState<LeaderboardSelection>("global");

  if (player === undefined) {
    return <p className={`text-muted-foreground ${PAGE_PADDING}`}>Chargement…</p>;
  }

  if (player === null) {
    return (
      <div
        className={`grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16 ${PAGE_PADDING}`}
      >
        <div className="flex flex-col gap-8">
          <PageHeader
            title={title}
            description="Choisis un pseudo pour jouer et apparaître dans le classement de la classe. Pas besoin de compte."
            actions={headerActions}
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
                  <GameIllustration gameId={game.id} className="w-20 shrink-0" />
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
    <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className={`flex min-w-0 flex-col gap-8 ${PAGE_PADDING}`}>
        <PageHeader
          title={title}
          actions={
            <>
              {headerActions}
              <div className="flex items-center gap-2 rounded-md border border-border bg-card py-1 pr-1 pl-3">
                <span className="text-sm text-muted-foreground">
                  Pseudo : <span className="font-bold text-foreground">{player.nickname}</span>
                </span>
                <Button variant="ghost" onClick={clear} className="min-h-9 px-2 text-sm">
                  Changer
                </Button>
              </div>
            </>
          }
        />
        <section aria-label="Mini-jeux" className="flex flex-col gap-4">
          {levels ? (
            <DifficultyPicker legend="Niveau des questions" value={levels} onChange={setLevels} />
          ) : null}
          <GameList
            shareCode={shareCode}
            availableGameIds={availableGameIds}
            selection={selection}
            onSelect={setSelection}
          />
        </section>
        <section aria-labelledby="study-title" className="flex flex-col gap-4">
          <h2 id="study-title" className="font-display text-2xl font-semibold">
            Réviser
          </h2>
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
      </div>
      {/* Flush right column from lg: stretches to the page bottom, its content stays in view. */}
      <aside className="border-t border-border bg-card lg:border-t-0 lg:border-l">
        <div className="flex flex-col gap-4 p-4 sm:p-6 lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto">
          <LiveLeaderboard
            courseId={courseId}
            highlightPlayerId={player.playerId}
            gameIds={availableGameIds}
            selection={selection}
            onSelectionChange={setSelection}
          />
          <Link
            href={`/c/${shareCode}/classement`}
            className={buttonClasses({ variant: "secondary", fullWidth: true })}
          >
            Classement plein écran
          </Link>
        </div>
      </aside>
    </div>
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
  selection,
  onSelect,
}: {
  shareCode: string;
  availableGameIds: readonly GameId[];
  selection: LeaderboardSelection;
  onSelect: (selection: LeaderboardSelection) => void;
}) {
  const games = GAMES.filter((game) => availableGameIds.includes(game.id));
  if (games.length === 0) {
    return <p className="text-muted-foreground">Aucun jeu disponible pour le moment.</p>;
  }
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {games.map((game) => {
        const selected = selection === game.id;
        return (
          <li key={game.id} className="relative flex">
            {/* The card selects the game's leaderboard; "Jouer" is a sibling, not nested, so each keeps its own tab stop. */}
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(selected ? "global" : game.id)}
              className={`flex w-full flex-col gap-3 rounded-md border-2 bg-card p-4 pb-20 text-left transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                selected ? "border-primary" : "border-border"
              }`}
            >
              <GameIllustration gameId={game.id} className="w-full" />
              <span className="font-display text-xl font-semibold">{game.name}</span>
              <span className="text-muted-foreground">{game.description}</span>
            </button>
            <Link
              href={`/c/${shareCode}/jouer/${game.id}`}
              prefetch
              className={`${buttonClasses({})} absolute inset-x-4 bottom-4 z-10`}
            >
              Jouer
              <span className="sr-only"> à {game.name}</span>
            </Link>
          </li>
        );
      })}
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
      // Study pages read only cached course data: the prefetch carries them whole.
      prefetch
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
