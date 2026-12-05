import type { JoinResponse } from "@/lib/play/client-types";
import { handlePlayPost } from "@/lib/play/http";
import { joinRequestSchema } from "@/lib/play/schemas";
import { joinCourse } from "@/lib/play/service";

/**
 * `POST /api/play/join` with `{ shareCode, nickname }`: creates a player in a
 * published course and answers `JoinResponse` (the token is only given here).
 */
export function POST(request: Request): Promise<Response> {
  return handlePlayPost(request, joinRequestSchema, async ({ shareCode, nickname }) => {
    const response: JoinResponse = await joinCourse(shareCode, nickname);
    return response;
  });
}
