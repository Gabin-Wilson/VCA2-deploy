import type { z } from "zod";

import { findCourseByAdminToken } from "@/lib/courses/admin";
import { ADMIN_TOKEN_HEADER } from "@/lib/config/generation";
import type { ApiErrorBody } from "@/lib/generation/api";
import { GenerationError } from "@/lib/generation/errors";
import type { CourseRow } from "@/lib/supabase/types";

/** Builds the readable JSON error every admin route answers with. */
function jsonError(message: string, status: number): Response {
  return Response.json({ error: message } satisfies ApiErrorBody, { status });
}

/**
 * Runs an admin API request: checks the `x-admin-token` header against the
 * course, validates the JSON body, then calls `run`. Errors become
 * `{ error }` responses: a `GenerationError` keeps its French message and
 * status, anything else answers 500 with a generic message, its detail
 * logged on the server (messages never contain secrets).
 *
 * @param request - Incoming request.
 * @param schema - Body schema.
 * @param run - Handler, given the authenticated course and the parsed body.
 * @param label - Name of the operation, for server logs.
 */
export async function handleAdminRequest<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
  run: (course: CourseRow, body: z.infer<Schema>) => Promise<unknown>,
  label: string,
): Promise<Response> {
  try {
    const token = request.headers.get(ADMIN_TOKEN_HEADER);
    const course = token ? await findCourseByAdminToken(token) : null;
    if (!course) return jsonError("Lien d'administration invalide ou expiré.", 401);

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return jsonError("Requête invalide.", 400);
    }
    const body = schema.safeParse(raw);
    if (!body.success) return jsonError("Requête invalide.", 400);

    return Response.json((await run(course, body.data)) ?? { ok: true });
  } catch (error) {
    if (error instanceof GenerationError) {
      if (error.status >= 500 || error.cause) {
        console.error(`${label} failed:`, error.message, error.cause);
      }
      return jsonError(error.message, error.status);
    }
    console.error(`${label} failed:`, error);
    return jsonError("Une erreur inattendue est survenue. Réessayer.", 500);
  }
}
