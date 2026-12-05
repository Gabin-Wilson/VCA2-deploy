import "server-only";

import { getServerConfig } from "@/lib/config/server";
import { secretsMatch } from "@/lib/security/tokens";

/**
 * Whether creating a course requires the teacher access code, that is whether
 * `TEACHER_ACCESS_CODE` is set. Unset means open creation (local development).
 *
 * @throws {ConfigError} If the server configuration is invalid.
 */
export function isTeacherCodeRequired(): boolean {
  return getServerConfig().TEACHER_ACCESS_CODE !== undefined;
}

/**
 * Checks the code typed by a teacher against `TEACHER_ACCESS_CODE`, in
 * constant time. Always true when no code is configured.
 *
 * @param input - Value of the « Code professeur » field, `null` when absent.
 * @throws {ConfigError} If the server configuration is invalid.
 */
export function checkTeacherCode(input: string | null): boolean {
  const expected = getServerConfig().TEACHER_ACCESS_CODE;
  if (expected === undefined) return true;
  return secretsMatch(input ?? "", expected);
}
