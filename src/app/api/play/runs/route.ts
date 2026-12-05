import type { StartRunResponse } from "@/lib/play/client-types";
import { handlePlayPost } from "@/lib/play/http";
import { startRunRequestSchema } from "@/lib/play/schemas";
import { authenticatePlayer, startRun } from "@/lib/play/service";

/**
 * `POST /api/play/runs` with `{ playerId, playerToken, gameId, difficulties? }`: starts a run
 * and answers `StartRunResponse`. The questions carry no correct answer.
 */
export function POST(request: Request): Promise<Response> {
  return handlePlayPost(request, startRunRequestSchema, async (input) => {
    const player = await authenticatePlayer(input.playerId, input.playerToken);
    const response: StartRunResponse = await startRun(player, input.gameId, input.difficulties);
    return response;
  });
}
