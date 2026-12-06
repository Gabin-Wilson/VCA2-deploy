"use server";

import { redirect } from "next/navigation";

import { getCurrentAccount } from "@/lib/accounts/session";
import { ownedCoursePath } from "@/lib/config/accounts";
import type { ActionState } from "@/lib/courses/action-state";
import { courseTitleSchema } from "@/lib/courses/schemas";
import { createCourse } from "@/lib/courses/teacher";

/**
 * Creates a course owned by the signed-in account from the title form, then
 * opens its owner page. An account is enough here.
 */
export async function createCourseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = courseTitleSchema.safeParse(formData.get("title"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let courseId: string;
  try {
    const account = await getCurrentAccount();
    if (!account) return { error: "Ta session a expiré. Reconnecte-toi." };
    ({ id: courseId } = await createCourse(parsed.data, account.id));
  } catch (error) {
    console.error("createCourseAction failed", error);
    return { error: "Impossible de créer le cours pour le moment. Réessaie dans un instant." };
  }
  // Outside the try block: redirect() works by throwing.
  redirect(ownedCoursePath(courseId));
}
