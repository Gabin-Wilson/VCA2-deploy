import { notFound } from "next/navigation";
import { Suspense } from "react";

import { GameRunner } from "@/components/play/game-runner";
import { REVIEW_GAME_ID } from "@/lib/config/game";
import { getPublishedCourseByShareCode } from "@/lib/play/service";

/** "Réviser mes erreurs": replays the questions the student last missed, without points. */
export default function ReviewPage({ params }: PageProps<"/c/[shareCode]/reviser">) {
  return (
    // The runner brings its own frame (top bar, main area).
    <Suspense
      fallback={
        <p data-fullscreen className="p-6 text-muted-foreground">
          Chargement…
        </p>
      }
    >
      <ReviewContent params={params} />
    </Suspense>
  );
}

async function ReviewContent({ params }: Pick<PageProps<"/c/[shareCode]/reviser">, "params">) {
  const { shareCode } = await params;
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();

  return (
    <GameRunner
      shareCode={course.share_code}
      gameId={REVIEW_GAME_ID}
      courseId={course.id}
      courseTitle={course.title}
    />
  );
}
