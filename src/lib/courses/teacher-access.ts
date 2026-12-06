import "server-only";

import type { CurrentAccount } from "@/lib/accounts/service";
import { getServerConfig } from "@/lib/config/server";
import { secretsMatch } from "@/lib/security/tokens";

/**
 * Whether unlocking course creation requires an access code, that is whether
 * `TEACHER_ACCESS_CODE` is set. Unset means course creation is open (local
 * development).
 *
 * @throws {ConfigError} If the server configuration is invalid.
 */
export function isTeacherCodeRequired(): boolean {
  return getServerConfig().TEACHER_ACCESS_CODE !== undefined;
}

/**
 * Checks the access code typed to unlock course creation and duplication
 * against `TEACHER_ACCESS_CODE`, in constant time. Always true when no code is
 * configured.
 *
 * @param input - Value of the access code field, `null` when absent.
 * @throws {ConfigError} If the server configuration is invalid.
 */
export function checkTeacherCode(input: string | null): boolean {
  const expected = getServerConfig().TEACHER_ACCESS_CODE;
  if (expected === undefined) return true;
  return secretsMatch(input ?? "", expected);
}

/**
 * Whether course creation is open to every account, that is no access code is
 * configured. Used as the fail-closed fallback when the database cannot store
 * the per-account right.
 *
 * @throws {ConfigError} If the server configuration is invalid.
 */
export function teacherCreationOpen(): boolean {
  return !isTeacherCodeRequired();
}

/**
 * Whether an account may create and duplicate courses: it unlocked creation
 * (access code typed once), or no code is configured. This is the single
 * check to replace when a paid subscription gates course creation.
 *
 * @throws {ConfigError} If the server configuration is invalid.
 */
export function canCreateCourses(account: Pick<CurrentAccount, "canCreateCourses">): boolean {
  return account.canCreateCourses || teacherCreationOpen();
}
