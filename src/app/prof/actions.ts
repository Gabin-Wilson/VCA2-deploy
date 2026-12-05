"use server";

import { redirect } from "next/navigation";

import { endSession, getCurrentAccount } from "@/lib/accounts/session";
import type { ActionState } from "@/lib/courses/action-state";
import { claimCourse } from "@/lib/courses/admin";
import { adminTokenFromInput } from "@/lib/courses/admin-access";

/** Signs the teacher out on this browser, then goes back home. */
export async function signOutAction(): Promise<void> {
  try {
    await endSession();
  } catch (error) {
    // The cookie is gone either way; a leftover row simply expires.
    console.error("signOutAction failed", error);
  }
  redirect("/");
}

/**
 * Attaches a course managed by its admin link to the signed-in account. The
 * `adminLink` field holds the full admin link or the bare token; on success
 * the teacher lands on the course's owner page.
 */
export async function claimCourseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formData.get("adminLink");
  const token = typeof raw === "string" ? adminTokenFromInput(raw) : "";
  if (!token) return { error: "Colle le lien d'administration du cours." };

  let courseId: string;
  try {
    const account = await getCurrentAccount();
    if (!account) return { error: "Ta session a expiré. Reconnecte-toi." };
    const course = await claimCourse(token, account.id);
    if (!course) {
      return { error: "Lien inconnu, ou cours déjà rattaché à un compte." };
    }
    courseId = course.id;
  } catch (error) {
    console.error("claimCourseAction failed", error);
    return { error: "Rattachement impossible pour le moment. Réessaie dans un instant." };
  }
  // Outside the try block: redirect() works by throwing.
  redirect(`/prof/cours/${courseId}`);
}
