import type { z } from "zod";

import { PlayError } from "./errors";
import type { ApiError } from "./client-types";
import { USER_FACING_FIELDS } from "./schemas";

/** Message shown for a malformed request. */
const BAD_REQUEST_MESSAGE = "Requête invalide";

/** Message shown for an unexpected failure; the detail only goes to the server log. */
const INTERNAL_ERROR_MESSAGE = "Une erreur est survenue, réessaie dans un instant";

/** Play responses carry player state and must never be cached. */
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function json(body: unknown, status: number): Response {
  return Response.json(body, { status, headers: NO_STORE_HEADERS });
}

function errorResponse(message: string, status: number): Response {
  const body: ApiError = { error: message };
  return json(body, status);
}

/**
 * Shared shell of the play POST routes: parses the JSON body, validates it,
 * runs the handler and maps failures to `{ error }` responses (400 invalid
 * request, `PlayError` status, 500 otherwise with the detail logged).
 * Request bodies are never logged: they carry player tokens.
 */
export async function handlePlayPost<S extends z.ZodType>(
  request: Request,
  schema: S,
  handler: (input: z.output<S>) => Promise<unknown>,
): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse(BAD_REQUEST_MESSAGE, 400);
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0];
    const userFacing = typeof field === "string" && USER_FACING_FIELDS.includes(field);
    return errorResponse(userFacing && issue ? issue.message : BAD_REQUEST_MESSAGE, 400);
  }

  try {
    return json(await handler(parsed.data), 200);
  } catch (error) {
    if (error instanceof PlayError) return errorResponse(error.message, error.status);
    console.error("Play API failure:", error);
    return errorResponse(INTERNAL_ERROR_MESSAGE, 500);
  }
}
