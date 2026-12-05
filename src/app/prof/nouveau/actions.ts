"use server";

import { redirect } from "next/navigation";

import type { ActionState } from "@/lib/courses/action-state";
import { courseTitleSchema } from "@/lib/courses/schemas";
import { createCourse } from "@/lib/courses/teacher";

/**
 * Creates a course from the title form, then sends the teacher to the admin
 * page whose URL carries the secret admin token.
 */
export async function createCourseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = courseTitleSchema.safeParse(formData.get("title"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let adminToken: string;
  try {
    ({ adminToken } = await createCourse(parsed.data));
  } catch (error) {
    console.error("createCourseAction failed", error);
    return { error: "Impossible de créer le cours pour le moment. Réessaie dans un instant." };
  }
  // Outside the try block: redirect() works by throwing.
  redirect(`/admin/${adminToken}`);
}
