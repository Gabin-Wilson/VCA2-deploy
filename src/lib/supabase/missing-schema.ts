/** PostgREST code: the called function is not in its schema cache. */
export const FUNCTION_NOT_FOUND = "PGRST202";
/** PostgREST code: the queried table is not in its schema cache. */
export const TABLE_NOT_FOUND = "PGRST205";
/** Postgres code: undefined table. */
export const UNDEFINED_TABLE = "42P01";
/** Postgres code: undefined column. */
export const UNDEFINED_COLUMN = "42703";

/** The part of a PostgREST error these helpers read. */
interface ErrorLike {
  code?: string | null;
}

/**
 * Whether the error means the database lacks the called function, i.e. the
 * migration `20261208090000_favorites_and_course_creation` is not applied yet.
 * Fallbacks built on it can be removed once that migration is everywhere.
 */
export function isMissingFunctionError(error: ErrorLike | null | undefined): boolean {
  return error?.code === FUNCTION_NOT_FOUND;
}

/**
 * Whether the error means the database lacks the queried table (see
 * {@link isMissingFunctionError} for why this is tolerated).
 */
export function isMissingTableError(error: ErrorLike | null | undefined): boolean {
  return error?.code === TABLE_NOT_FOUND || error?.code === UNDEFINED_TABLE;
}

/**
 * Whether the error means the database lacks a selected column (see
 * {@link isMissingFunctionError} for why this is tolerated).
 */
export function isMissingColumnError(error: ErrorLike | null | undefined): boolean {
  return error?.code === UNDEFINED_COLUMN;
}
