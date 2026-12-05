import type { AnswerResult } from "@/lib/play/client-types";
import { handlePlayPost } from "@/lib/play/http";
import { answerRequestSchema } from "@/lib/play/schemas";
import { authenticatePlayer, submitAnswer } from "@/lib/play/service";

/**
 * `POST /api/play/answer` with `{ runId, playerId, playerToken, questionId,
 * elapsedMs, choiceIndex | typed }`: records the answer and reveals the verdict as
 * `AnswerResult`. This is the only response that carries a correct answer.
 */
export function POST(request: Request): Promise<Response> {
  return handlePlayPost(request, answerRequestSchema, async (input) => {
    const player = await authenticatePlayer(input.playerId, input.playerToken);
    const response: AnswerResult = await submitAnswer(player, input);
    return response;
  });
}
