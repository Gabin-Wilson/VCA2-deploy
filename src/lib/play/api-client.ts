import type { AnswerResult, AnswerSubmission, Difficulty, TypedAttempt } from "@/lib/game/types";

import type { AttemptResponse, JoinResponse, StartRunResponse } from "./client-types";

/** Error thrown by the API wrappers; `message` is French text fit for display. */
export class ApiClientError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

/** Player credentials sent with every authenticated call. */
export interface PlayerCredentials {
  playerId: string;
  playerToken: string;
}

const NETWORK_ERROR_MESSAGE = "Connexion impossible. Vérifie ta connexion et réessaie.";
const UNKNOWN_ERROR_MESSAGE = "Une erreur est survenue. Réessaie.";

async function post<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError(0, NETWORK_ERROR_MESSAGE);
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON body: fall through to the generic message below.
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : UNKNOWN_ERROR_MESSAGE;
    throw new ApiClientError(response.status, message);
  }
  return payload as T;
}

/** Joins a course with a nickname (`POST /api/play/join`). */
export function joinCourse(shareCode: string, nickname: string): Promise<JoinResponse> {
  return post<JoinResponse>("/api/play/join", { shareCode, nickname });
}

/** Starts a run of a game (`POST /api/play/runs`). */
export function startRun(
  player: PlayerCredentials,
  gameId: string,
  difficulties?: readonly Difficulty[],
): Promise<StartRunResponse> {
  return post<StartRunResponse>("/api/play/runs", {
    playerId: player.playerId,
    playerToken: player.playerToken,
    gameId,
    ...(difficulties ? { difficulties } : {}),
  });
}

/** Submits one answer of a run (`POST /api/play/answer`). */
export function submitAnswer(
  player: PlayerCredentials,
  runId: string,
  answer: AnswerSubmission,
): Promise<AnswerResult> {
  return post<AnswerResult>("/api/play/answer", {
    runId,
    playerId: player.playerId,
    playerToken: player.playerToken,
    questionId: answer.questionId,
    // Exactly one of the three is present, the server refuses a mix.
    ...("typed" in answer
      ? { typed: answer.typed }
      : "timedOut" in answer
        ? { timedOut: true }
        : { choiceIndex: answer.choiceIndex }),
    elapsedMs: Math.round(answer.elapsedMs),
  });
}

/**
 * Tries a typed answer in a game that allows retries (`POST /api/play/attempt`,
 * ADR 0020): the verdict when right and recorded, `null` when wrong.
 */
export async function tryAnswer(
  player: PlayerCredentials,
  runId: string,
  attempt: TypedAttempt,
): Promise<AnswerResult | null> {
  const response = await post<AttemptResponse>("/api/play/attempt", {
    runId,
    playerId: player.playerId,
    playerToken: player.playerToken,
    questionId: attempt.questionId,
    typed: attempt.typed,
    elapsedMs: Math.round(attempt.elapsedMs),
  });
  return response.result;
}
