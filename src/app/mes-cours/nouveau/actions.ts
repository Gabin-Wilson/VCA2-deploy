"use server";

import { redirect } from "next/navigation";

import { getCurrentAccount } from "@/lib/accounts/session";
import { enableCourseCreation } from "@/lib/accounts/service";
import { NEW_COURSE_PATH, ownedCoursePath } from "@/lib/config/accounts";
import type { ActionState } from "@/lib/courses/action-state";
import { courseTitleSchema } from "@/lib/courses/schemas";
import { canCreateCourses, checkTeacherCode } from "@/lib/courses/teacher-access";
import { createCourse } from "@/lib/courses/teacher";

/**
 * Creates a course owned by the signed-in account from the title form, then
 * opens its owner page. Needs an account that may create courses.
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
    if (!canCreateCourses(account)) {
      return { error: "Débloque d'abord la création de cours avec le code d'accès." };
    }
    ({ id: courseId } = await createCourse(parsed.data, account.id));
  } catch (error) {
    console.error("createCourseAction failed", error);
    return { error: "Impossible de créer le cours pour le moment. Réessaie dans un instant." };
  }
  // Outside the try block: redirect() works by throwing.
  redirect(ownedCoursePath(courseId));
}

/**
 * Unlocks course creation for the signed-in account when the access code
 * (`accessCode` field) is right, then reloads the page so the course form
 * shows. The unlock is stored on the account: the code is typed once.
 */
export async function unlockCourseCreationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const code = formData.get("accessCode");
  try {
    const account = await getCurrentAccount();
    if (!account) return { error: "Ta session a expiré. Reconnecte-toi." };
    if (!checkTeacherCode(typeof code === "string" ? code : null)) {
      return { error: "Code d'accès incorrect." };
    }
    if (!(await enableCourseCreation(account.id))) {
      return {
        error:
          "La création de cours n'est pas encore disponible : la base de données doit être mise à jour.",
      };
    }
  } catch (error) {
    console.error("unlockCourseCreationAction failed", error);
    return {
      error: "Impossible de débloquer la création pour le moment. Réessaie dans un instant.",
    };
  }
  // Outside the try block: redirect() works by throwing.
  redirect(NEW_COURSE_PATH);
}
