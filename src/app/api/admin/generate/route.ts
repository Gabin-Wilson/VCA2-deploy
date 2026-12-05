import { generateRequestSchema } from "@/lib/generation/api";
import { runGeneration } from "@/lib/generation/service";

import { handleAdminRequest } from "../admin-route";

/**
 * Generation can take minutes. Next.js requires a literal here: keep it equal
 * to `GENERATION_MAX_DURATION_S` in `src/lib/config/generation.ts`.
 */
export const maxDuration = 300;

/** Generates questions from the course documents and adds them to the course. */
export async function POST(request: Request): Promise<Response> {
  return handleAdminRequest(
    request,
    generateRequestSchema,
    (course, body) => runGeneration(course.id, body),
    "Question generation",
  );
}
