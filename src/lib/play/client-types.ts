/**
 * Request-independent response types of the play API, shared by the route
 * handlers and the student pages. Type-only: safe to import from the browser.
 */

import type { GameSpeed } from "@/lib/config/game";
import type { CrosswordLayout } from "@/lib/game/crossword";
import type { AnswerResult, PublicQuestion } from "@/lib/game/types";

export type { AnswerResult, PublicQuestion };

/** Response of `POST /api/play/join`. The token is shown once and never stored in clear. */
export interface JoinResponse {
  playerId: string;
  playerToken: string;
  nickname: string;
  courseId: string;
}

/** Response of `POST /api/play/runs`: the questions of the run, without answers. */
export interface StartRunResponse {
  runId: string;
  questions: PublicQuestion[];
  /** Speed of the timed games, set by the teacher for the course. */
  speed: GameSpeed;
  /** Grid of a "Mots fléchés" run, without letters; absent for the other games. */
  crossword?: CrosswordLayout;
}

/**
 * Response of `POST /api/play/attempt`: the verdict when the answer is right
 * and recorded, `null` when it is wrong (nothing recorded, nothing revealed).
 */
export interface AttemptResponse {
  result: AnswerResult | null;
}

/** Body of every error response; `error` is a message in French fit for display. */
export interface ApiError {
  error: string;
}
