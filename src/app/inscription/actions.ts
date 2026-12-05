"use server";

import { redirect } from "next/navigation";

import type { AuthFormState } from "@/lib/accounts/action-state";
import { safeNextPath, signUpSchema } from "@/lib/accounts/schemas";
import { createAccount } from "@/lib/accounts/service";
import { startSession } from "@/lib/accounts/session";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { checkTeacherCode } from "@/lib/courses/teacher-access";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Creates a teacher account, signs it in, then sends the teacher to the
 * `next` field (a path of this site) or to their courses. When
 * `TEACHER_ACCESS_CODE` is set, the `teacherCode` field must match it: only
 * teachers can create courses and spend the Claude API budget.
 */
export async function signUpAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const echo = { email: text(formData, "email"), displayName: text(formData, "displayName") };
  const next = safeNextPath(formData.get("next"), TEACHER_HOME_PATH);

  if (!checkTeacherCode(text(formData, "teacherCode") || null)) {
    return { error: "Code professeur incorrect.", ...echo };
  }
  const parsed = signUpSchema.safeParse({ ...echo, password: text(formData, "password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, ...echo };

  try {
    const account = await createAccount(parsed.data);
    if (account === "email-taken") {
      return { error: "Un compte existe déjà avec cette adresse. Connecte-toi.", ...echo };
    }
    await startSession(account.id);
  } catch (error) {
    console.error("signUpAction failed", error);
    return {
      error: "Impossible de créer le compte pour le moment. Réessaie dans un instant.",
      ...echo,
    };
  }
  // Outside the try block: redirect() works by throwing.
  redirect(next);
}
