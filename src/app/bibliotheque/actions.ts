"use server";

import { redirect } from "next/navigation";

import { getCurrentAccount } from "@/lib/accounts/session";
import { ownedCoursePath } from "@/lib/config/accounts";
import type { ActionState } from "@/lib/courses/action-state";
import { canCreateCourses } from "@/lib/courses/teacher-access";
import { forkCourse } from "@/lib/library/service";

/**
 * Duplicates the public course named by the `sourceId` field into a private
 * draft of the signed-in account, then opens the copy. Needs an account that
 * may create courses: the copy carries the correct answers, which students
 * must not see.
 */
export async function forkCourseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const sourceId = formData.get("sourceId");
  if (typeof sourceId !== "string") return { error: "Cours introuvable." };

  let courseId: string;
  try {
    const account = await getCurrentAccount();
    if (!account) return { error: "Connecte-toi pour dupliquer un cours." };
    if (!canCreateCourses(account)) {
      return {
        error:
          "Pour dupliquer un cours, débloque la création avec le code d'accès, depuis « Créer un cours ».",
      };
    }
    const result = await forkCourse(sourceId, account.id);
    if (result === "not-remixable") {
      return { error: "Ce cours n'est plus disponible à la duplication." };
    }
    courseId = result;
  } catch (error) {
    console.error("forkCourseAction failed", error);
    return { error: "Duplication impossible pour le moment. Réessaie dans un instant." };
  }
  // Outside the try block: redirect() works by throwing.
  redirect(ownedCoursePath(courseId));
}
