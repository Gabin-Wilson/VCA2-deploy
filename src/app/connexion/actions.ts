"use server";

import { redirect } from "next/navigation";

import type { AuthFormState } from "@/lib/accounts/action-state";
import { safeNextPath, signInSchema } from "@/lib/accounts/schemas";
import { verifyCredentials } from "@/lib/accounts/service";
import { startSession } from "@/lib/accounts/session";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";

/** Same message for an unknown e-mail and a wrong password: it does not reveal which accounts exist. */
const BAD_CREDENTIALS = "E-mail ou mot de passe incorrect.";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Signs an account in, then sends them to the `next` field (a path of this
 * site) or to their courses.
 */
export async function signInAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = text(formData, "email");
  const next = safeNextPath(formData.get("next"), TEACHER_HOME_PATH);
  const parsed = signInSchema.safeParse({ email, password: text(formData, "password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };

  try {
    const account = await verifyCredentials(parsed.data);
    if (!account) return { error: BAD_CREDENTIALS, email };
    await startSession(account.id);
  } catch (error) {
    console.error("signInAction failed", error);
    return { error: "Connexion impossible pour le moment. Réessaie dans un instant.", email };
  }
  // Outside the try block: redirect() works by throwing.
  redirect(next);
}
