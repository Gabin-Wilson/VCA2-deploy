import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LiveLeaderboard } from "@/components/leaderboard/live-leaderboard";
import { Card } from "@/components/ui/card";
import { GAME_IDS } from "@/lib/config/game";
import { getPublicConfig } from "@/lib/config/public";
import { getPublishedCourseByShareCode } from "@/lib/play/service";

/**
 * Projectable leaderboard of a published course: share code, global board and
 * one board per game. Params are awaited inside Suspense so the shell renders first.
 */
export default function LeaderboardPage({ params }: PageProps<"/c/[shareCode]/classement">) {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-8">
      <Suspense fallback={<p className="text-xl text-muted-foreground">Chargement…</p>}>
        <LeaderboardContent params={params} />
      </Suspense>
    </main>
  );
}

async function LeaderboardContent({
  params,
}: Pick<PageProps<"/c/[shareCode]/classement">, "params">) {
  const { shareCode } = await params;
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();

  const host = new URL(getPublicConfig().NEXT_PUBLIC_APP_URL).host;

  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{course.title}</h1>
        <p className="text-2xl text-muted-foreground sm:text-3xl">
          Rejoins sur {host}/c/
          <span className="font-mono font-bold tracking-widest text-foreground">
            {course.share_code}
          </span>
        </p>
      </header>

      <Card>
        <LiveLeaderboard courseId={course.id} variant="projected" />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {GAME_IDS.map((gameId) => (
          <Card key={gameId}>
            <LiveLeaderboard courseId={course.id} variant="projected" gameId={gameId} />
          </Card>
        ))}
      </div>
    </>
  );
}
