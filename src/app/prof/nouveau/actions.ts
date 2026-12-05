"use server";

import { redirect } from "next/navigation";

import type { ActionState } from "@/lib/courses/action-state";
import { courseTitleSchema } from "@/lib/courses/schemas";
import { checkTeacherCode } from "@/lib/courses/teacher-access";
import { createCourse } from "@/lib/courses/teacher";

/** Shown when the teacher access code is missing or wrong. */
const BAD_TEACHER_CODE = "Code professeur incorrect";

/**
 * Creates a course from the title form, then sends the teacher to the admin
 * page whose URL carries the secret admin token. When `TEACHER_ACCESS_CODE`
 * is set, the `teacherCode` field must match it: this keeps strangers from
 * creating courses and spending the Claude API budget.
 */
export async function createCourseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const teacherCode = formData.get("teacherCode");
  if (!checkTeacherCode(typeof teacherCode === "string" ? teacherCode : null)) {
    return { error: BAD_TEACHER_CODE };
  }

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
