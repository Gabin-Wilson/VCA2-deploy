import "server-only";

import { io } from "next/cache";

import { SESSION_DURATION_DAYS } from "@/lib/config/accounts";
import { hashPassword, verifyPassword } from "@/lib/security/passwords";
import { generateSecretToken, hashToken } from "@/lib/security/tokens";
import { teacherCreationOpen } from "@/lib/courses/teacher-access";
import { isMissingNamedColumnError } from "@/lib/supabase/missing-schema";
import { getSupabaseAdmin } from "@/lib/supabase/server";

import type { SignInInput, SignUpInput } from "./schemas";

/** Postgres error code for a unique constraint violation. */
const UNIQUE_VIOLATION = "23505";

/** Column added by migration `20261208090000_favorites_and_course_creation`. */
const CREATION_COLUMN = "can_create_courses";

/**
 * Whether the error is the missing `accounts.can_create_courses` column
 * (migration not applied yet). Any other missing column is a real failure.
 */
function isMissingCreationColumn(error: Parameters<typeof isMissingNamedColumnError>[0]): boolean {
  return isMissingNamedColumnError(error, CREATION_COLUMN);
}

/**
 * Value of `canCreateCourses` while the database lacks the
 * `accounts.can_create_courses` column. Fails closed: sign-up is open, so
 * granting creation to every account would bypass the access code. It is
 * granted only when no code is required (local development). The column-less
 * fallbacks below can be removed once the migration is applied everywhere.
 *
 * @throws {ConfigError} If the server configuration is invalid.
 */
function legacyCanCreateCourses(): boolean {
  return teacherCreationOpen();
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The signed-in teacher, as pages and actions see it: never the password hash. */
export interface CurrentAccount {
  id: string;
  email: string;
  displayName: string;
  /** Whether the account may create and duplicate courses (`accounts.can_create_courses`). */
  canCreateCourses: boolean;
}

/**
 * Hash checked when the e-mail matches no account, so a failed sign-in takes
 * the same time whether the account exists or not. Computed once, lazily.
 */
let dummyHash: Promise<string> | undefined;

/**
 * Creates a teacher account.
 *
 * @returns The new account, or `"email-taken"` when the e-mail is already used.
 * @throws If the insert fails for another reason.
 */
export async function createAccount(input: SignUpInput): Promise<CurrentAccount | "email-taken"> {
  const db = getSupabaseAdmin();
  const row = {
    email: input.email,
    display_name: input.displayName,
    password_hash: await hashPassword(input.password),
  };
  let { data, error } = await db
    .from("accounts")
    .insert(row)
    .select("id, email, display_name, can_create_courses")
    .single();
  if (isMissingCreationColumn(error)) {
    // Legacy schema: the statement failed as a whole, so nothing was inserted.
    // Insert again without the missing column in RETURNING.
    const legacy = await db.from("accounts").insert(row).select("id, email, display_name").single();
    error = legacy.error;
    data = legacy.data && { ...legacy.data, can_create_courses: legacyCanCreateCourses() };
  }
  if (error) {
    if (error.code === UNIQUE_VIOLATION) return "email-taken";
    throw new Error(`Account creation failed: ${error.message}`);
  }
  if (!data) throw new Error("Account creation failed: no row returned");
  return {
    id: data.id,
    email: data.email,
    displayName: data.display_name,
    canCreateCourses: data.can_create_courses,
  };
}

/**
 * Checks an e-mail and password pair.
 *
 * @returns The account, or `null` when either is wrong (the caller must not say which).
 * @throws If the query fails.
 */
export async function verifyCredentials(input: SignInInput): Promise<CurrentAccount | null> {
  const db = getSupabaseAdmin();
  let { data, error } = await db
    .from("accounts")
    .select("id, email, display_name, can_create_courses, password_hash")
    .eq("email", input.email)
    .maybeSingle();
  if (isMissingCreationColumn(error)) {
    const legacy = await db
      .from("accounts")
      .select("id, email, display_name, password_hash")
      .eq("email", input.email)
      .maybeSingle();
    error = legacy.error;
    data = legacy.data && { ...legacy.data, can_create_courses: legacyCanCreateCourses() };
  }
  if (error) throw new Error(`Account lookup failed: ${error.message}`);
  if (!data) {
    dummyHash ??= hashPassword("unused-password-for-constant-time");
    await verifyPassword(input.password, await dummyHash);
    return null;
  }
  if (!(await verifyPassword(input.password, data.password_hash))) return null;
  return {
    id: data.id,
    email: data.email,
    displayName: data.display_name,
    canCreateCourses: data.can_create_courses,
  };
}

/**
 * Opens a session for an account and clears its expired ones.
 *
 * @returns The raw session token for the cookie, and its expiry date. Only its hash is stored.
 * @throws If the insert fails.
 */
export async function createSession(
  accountId: string,
): Promise<{ token: string; expiresAt: Date }> {
  const db = getSupabaseAdmin();
  const token = generateSecretToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_DAYS * DAY_MS);

  // Housekeeping only: a failure here must not block the sign-in.
  await db
    .from("sessions")
    .delete()
    .eq("account_id", accountId)
    .lt("expires_at", new Date().toISOString());

  const { error } = await db.from("sessions").insert({
    account_id: accountId,
    token_hash: hashToken(token),
    expires_at: expiresAt.toISOString(),
  });
  if (error) throw new Error(`Session creation failed: ${error.message}`);
  return { token, expiresAt };
}

/** A session row with its account embedded (the generated types declare no relationships). */
interface SessionWithAccount {
  account_id: string;
  accounts: {
    id: string;
    email: string;
    display_name: string;
    can_create_courses: boolean;
  } | null;
}

/**
 * Finds the account of a live session.
 *
 * @param token - Raw token from the session cookie.
 * @returns The account, or `null` when the session is unknown or expired.
 * @throws If a query fails.
 */
export async function findAccountBySessionToken(token: string): Promise<CurrentAccount | null> {
  if (!token) return null;
  // The session expiry is checked against the current time, which must be read
  // per request: io() tells Next.js so (it resolves at once during a request).
  await io();
  // One round trip: the account is embedded through the `sessions.account_id`
  // foreign key, instead of a second query once the session is found.
  const lookup = (columns: string) =>
    getSupabaseAdmin()
      .from("sessions")
      .select(`account_id, accounts(${columns})`)
      .eq("token_hash", hashToken(token))
      .gt("expires_at", new Date().toISOString())
      .maybeSingle<SessionWithAccount>();
  let { data: session, error } = await lookup(`id, email, display_name, ${CREATION_COLUMN}`);
  if (isMissingCreationColumn(error)) {
    ({ data: session, error } = await lookup("id, email, display_name"));
    if (session?.accounts) {
      session.accounts.can_create_courses = legacyCanCreateCourses();
    }
  }
  if (error) throw new Error(`Session lookup failed: ${error.message}`);
  const account = session?.accounts;
  if (!account) return null;
  return {
    id: account.id,
    email: account.email,
    displayName: account.display_name,
    canCreateCourses: account.can_create_courses,
  };
}

/**
 * Deletes the session of a raw token, if any (sign-out).
 *
 * @throws If the delete fails.
 */
export async function deleteSession(token: string): Promise<void> {
  if (!token) return;
  const { error } = await getSupabaseAdmin()
    .from("sessions")
    .delete()
    .eq("token_hash", hashToken(token));
  if (error) throw new Error(`Session deletion failed: ${error.message}`);
}

/**
 * Unlocks course creation for an account, once (typically after it typed the
 * right access code).
 *
 * @returns `false` when the right could not be stored because the database
 *   lacks the `can_create_courses` column (migration not applied yet).
 * @throws If the update fails.
 */
export async function enableCourseCreation(accountId: string): Promise<boolean> {
  const { error } = await getSupabaseAdmin()
    .from("accounts")
    .update({ can_create_courses: true })
    .eq("id", accountId);
  // Column missing: nothing can be stored, and the legacy fallback does not grant it.
  if (isMissingCreationColumn(error)) return false;
  if (error) throw new Error(`Course creation unlock failed: ${error.message}`);
  return true;
}
