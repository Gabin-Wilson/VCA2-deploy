import { notFound } from "next/navigation";
import { Suspense } from "react";

import { GameRunner } from "@/components/play/game-runner";
import { isGameId } from "@/lib/config/game";
import { getPublishedCourseByShareCode } from "@/lib/play/service";

/** Game runner page: validates the course and the game, then hands over to the client runner. */
export default function PlayPage({ params }: PageProps<"/c/[shareCode]/jouer/[gameId]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <PlayContent params={params} />
      </Suspense>
    </main>
  );
}

async function PlayContent({ params }: Pick<PageProps<"/c/[shareCode]/jouer/[gameId]">, "params">) {
  const { shareCode, gameId } = await params;
  if (!isGameId(gameId)) notFound();
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();

  return <GameRunner shareCode={course.share_code} gameId={gameId} />;
}
