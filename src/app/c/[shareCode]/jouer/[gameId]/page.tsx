import { notFound } from "next/navigation";
import { Suspense } from "react";

import { GameRunner } from "@/components/play/game-runner";
import { isGameId } from "@/lib/config/game";
import { getPublishedCourseByShareCode } from "@/lib/play/service";

/** Game runner page: validates the course and the game, then hands over to the client runner. */
export default function PlayPage({ params }: PageProps<"/c/[shareCode]/jouer/[gameId]">) {
  return (
    // The game brings its own frame (top bar, main area, leaderboard).
    <Suspense
      fallback={
        <p data-fullscreen className="p-6 text-muted-foreground">
          Chargement…
        </p>
      }
    >
      <PlayContent params={params} />
    </Suspense>
  );
}

async function PlayContent({ params }: Pick<PageProps<"/c/[shareCode]/jouer/[gameId]">, "params">) {
  const { shareCode, gameId } = await params;
  if (!isGameId(gameId)) notFound();
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();

  return (
    <GameRunner
      shareCode={course.share_code}
      gameId={gameId}
      courseId={course.id}
      courseTitle={course.title}
    />
  );
}
