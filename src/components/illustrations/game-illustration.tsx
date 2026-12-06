import { REVIEW_GAME_ID, type RunGameId } from "@/lib/config/game";

import type { IllustrationComponent } from "./illustration";
import { ArrowWordsIllustration } from "./games/arrow-words";
import { AsteroidsIllustration } from "./games/asteroids";
import { FallingAnswersIllustration } from "./games/falling-answers";
import { FallbackIllustration } from "./games/fallback";
import { QuizChronoIllustration } from "./games/quiz-chrono";
import { ReviewIllustration } from "./games/review";
import { SurvivalIllustration } from "./games/survival";

/**
 * Illustration of each mini-game and of the review. Typed on `RunGameId` so a
 * game added to `GAME_IDS` without art fails the type check.
 */
export const GAME_ILLUSTRATIONS: Record<RunGameId, IllustrationComponent> = {
  "quiz-chrono": QuizChronoIllustration,
  survival: SurvivalIllustration,
  "falling-answers": FallingAnswersIllustration,
  asteroids: AsteroidsIllustration,
  "arrow-words": ArrowWordsIllustration,
  [REVIEW_GAME_ID]: ReviewIllustration,
};

/**
 * Illustration of a game, or the generic one for an unknown id. The art scales
 * to fill its wrapper, which carries `className`: the caller sets the width
 * (e.g. `w-full` or `w-24`); the height follows the 4:3 ratio.
 *
 * @param props.gameId - A mini-game id or `REVIEW_GAME_ID`.
 * @param props.className - Classes of the wrapper (width).
 */
export function GameIllustration({ gameId, className }: { gameId: string; className?: string }) {
  const Art = Object.hasOwn(GAME_ILLUSTRATIONS, gameId)
    ? GAME_ILLUSTRATIONS[gameId as RunGameId]
    : FallbackIllustration;
  return (
    <div
      className={`aspect-[4/3] overflow-hidden rounded-md [&>svg]:block [&>svg]:size-full ${className ?? ""}`}
    >
      <Art />
    </div>
  );
}
