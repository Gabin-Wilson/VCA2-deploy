import { ADMIN_COURSE_ID_HEADER, ADMIN_TOKEN_HEADER } from "@/lib/config/generation";

/**
 * How a teacher proves they manage a course (ADR 0008). Serializable, so
 * server pages hand it to client components, which send it back with every
 * admin action or API call:
 * - `token`: the secret admin link of a course without an owner (ADR 0002);
 * - `owner`: the course id, checked against the signed-in account's courses.
 *
 * Neither is trusted as is: the server resolves it again on every request.
 */
export type AdminAccess = { kind: "token"; token: string } | { kind: "owner"; courseId: string };

/** Form field names carrying an {@link AdminAccess} to the admin server actions. */
export const ADMIN_ACCESS_FIELDS = { token: "token", courseId: "courseId" } as const;

/** HTTP headers carrying an {@link AdminAccess} to the admin API routes. */
export function adminAccessHeaders(access: AdminAccess): Record<string, string> {
  return access.kind === "token"
    ? { [ADMIN_TOKEN_HEADER]: access.token }
    : { [ADMIN_COURSE_ID_HEADER]: access.courseId };
}

/**
 * Extracts the admin token from what a teacher pastes: a full admin link
 * (`https://…/admin/<token>`) or the bare token.
 */
export function adminTokenFromInput(input: string): string {
  const trimmed = input.trim();
  const match = /\/admin\/([^/?#\s]+)/.exec(trimmed);
  if (!match) return trimmed;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    // A malformed escape cannot be a token we issued (they are base64url).
    return "";
  }
}
