/**
 * Settings for accounts and their sessions (ADR 0008). Adjust them
 * here, not in the code that uses them.
 */

/** Shortest accepted password, in characters. */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Longest accepted password, in characters. Bounds the work of a single
 * scrypt call, so a huge password cannot tie up the server.
 */
export const MAX_PASSWORD_LENGTH = 128;

/** Longest display name, in characters (matches the `accounts.display_name` check). */
export const MAX_DISPLAY_NAME_LENGTH = 60;

/** Longest e-mail address, in characters (matches the `accounts.email` check). */
export const MAX_EMAIL_LENGTH = 254;

/** Lifetime of a session, in days. The account holder signs in again after it. */
export const SESSION_DURATION_DAYS = 30;

/**
 * Name of the httpOnly cookie holding the raw session token. It keeps the
 * working name `vca2`: renaming it would sign every account out.
 */
export const SESSION_COOKIE_NAME = "vca2_session";

/**
 * scrypt cost parameters for password hashing. N = 2^15 with r = 8 uses
 * 32 MiB and takes tens of milliseconds: slow enough against offline
 * guessing, fast enough for a login. Changing them only affects new hashes,
 * since each hash stores its own parameters.
 */
export const SCRYPT_PARAMS = { N: 2 ** 15, r: 8, p: 1 } as const;

/** Random salt length of a password hash, in bytes. */
export const SCRYPT_SALT_BYTES = 16;

/** Derived key length of a password hash, in bytes. */
export const SCRYPT_KEY_BYTES = 64;

/** Page an account lands on after signing in, when no other page was asked for. */
export const TEACHER_HOME_PATH = "/mes-cours";

/** Course creation page; a signed-out visitor goes through sign-in (or sign-up) first. */
export const NEW_COURSE_PATH = "/mes-cours/nouveau";

/**
 * Owner page of a course (settings, questions, library listing).
 *
 * @param courseId - Identifier of a course owned by the signed-in account.
 */
export function ownedCoursePath(courseId: string): string {
  return `${TEACHER_HOME_PATH}/${courseId}`;
}

/**
 * Former `/prof…` routes and their new home, served as permanent redirects
 * by `next.config.ts`. The most specific source comes first.
 */
export const LEGACY_ACCOUNT_REDIRECTS = [
  { source: "/prof/cours/:courseId", destination: `${TEACHER_HOME_PATH}/:courseId` },
  { source: "/prof/nouveau", destination: NEW_COURSE_PATH },
  { source: "/prof", destination: TEACHER_HOME_PATH },
] as const;

/** Query parameter set on the course list after a course was deleted, to confirm it. */
export const COURSE_DELETED_PARAM = "supprime";

/** Sign-in page, where pages that need an account send signed-out visitors. */
export const SIGN_IN_PATH = "/connexion";

/** Sign-up page, offered next to sign-in to signed-out visitors. */
export const SIGN_UP_PATH = "/inscription";
