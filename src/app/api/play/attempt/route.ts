import type { AttemptResponse } from "@/lib/play/client-types";
import { handlePlayPost } from "@/lib/play/http";
import { attemptRequestSchema } from "@/lib/play/schemas";
import { tryTypedAnswer } from "@/lib/play/service";

/**
 * `POST /api/play/attempt` with `{ runId, playerId, playerToken, questionId,
 * elapsedMs, typed }`: tries a typed answer in a game that allows retries
 * (ADR 0020). A right answer is recorded and its verdict revealed; a wrong one
 * gives `{ result: null }`, with nothing recorded and no answer revealed.
 */
export function POST(request: Request): Promise<Response> {
  return handlePlayPost(request, attemptRequestSchema, async (input) => {
    const response: AttemptResponse = { result: await tryTypedAnswer(input) };
    return response;
  });
}
