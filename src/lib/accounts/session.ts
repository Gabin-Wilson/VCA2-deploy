import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { SESSION_COOKIE_NAME, SIGN_IN_PATH } from "@/lib/config/accounts";
import { getPublicConfig } from "@/lib/config/public";

import {
  createSession,
  deleteSession,
  findAccountBySessionToken,
  type CurrentAccount,
} from "./service";

/**
 * Session cookie handling: the data access layer every page and action uses
 * to know who is signed in. Reading works anywhere on the server; starting
 * and ending a session only in server actions and route handlers, where
 * Next.js can send `Set-Cookie`.
 */

/**
 * Returns the signed-in teacher, or `null`. Cached per request, so several
 * components can ask without repeating the database lookups. With Cache
 * Components, callers must sit behind a `<Suspense>` boundary.
 *
 * @throws If a query fails.
 */
export const getCurrentAccount = cache(async (): Promise<CurrentAccount | null> => {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return token ? findAccountBySessionToken(token) : null;
});

/**
 * Returns the signed-in teacher, or sends the visitor to the sign-in page,
 * which brings them back to `nextPath` afterwards.
 *
 * @param nextPath - Path of this site to return to after signing in.
 */
export async function requireAccount(nextPath: string): Promise<CurrentAccount> {
  const account = await getCurrentAccount();
  if (!account) redirect(`${SIGN_IN_PATH}?suite=${encodeURIComponent(nextPath)}`);
  return account;
}

/**
 * Opens a session for `accountId` and stores its token in an httpOnly cookie.
 * Server actions and route handlers only.
 *
 * @throws If the session cannot be stored.
 */
export async function startSession(accountId: string): Promise<void> {
  const { token, expiresAt } = await createSession(accountId);
  (await cookies()).set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    // Lax: sent on top-level navigations from other sites (links in an
    // e-mail), not on their cross-site POST requests.
    sameSite: "lax",
    secure: getPublicConfig().NEXT_PUBLIC_APP_URL.startsWith("https://"),
    path: "/",
    expires: expiresAt,
  });
}

/**
 * Deletes the current session in the database and its cookie. Server actions
 * and route handlers only.
 *
 * @throws If the session cannot be deleted.
 */
export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (token) await deleteSession(token);
  store.delete(SESSION_COOKIE_NAME);
}
