"use server";

import { refresh } from "next/cache";

import { getCurrentAccount } from "@/lib/accounts/session";
import { findOwnedCourse } from "@/lib/courses/admin";
import { listingSettingsSchema } from "@/lib/library/schemas";
import { updateCourseListing } from "@/lib/library/service";

import type { ListingFormState, ListingFormValues } from "./listing-form-state";

function readValues(formData: FormData): ListingFormValues {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    visibility: text("visibility") === "public" ? "public" : "private",
    subject: text("subject"),
    level: text("level"),
    description: text("description"),
    allowRemix: formData.get("allowRemix") === "on",
  };
}

/**
 * Saves the library settings of a course (visibility, subject, level,
 * description, duplication). Only the signed-in owner may: the course id is
 * checked against the session on every call.
 */
export async function updateListingAction(
  _previous: ListingFormState,
  formData: FormData,
): Promise<ListingFormState> {
  const values = readValues(formData);
  try {
    const account = await getCurrentAccount();
    const courseId = formData.get("courseId");
    const course =
      account && typeof courseId === "string" ? await findOwnedCourse(courseId, account.id) : null;
    if (!course) return { error: "Accès refusé : session expirée ou cours introuvable.", values };

    const parsed = listingSettingsSchema.safeParse(values);
    if (!parsed.success) return { error: parsed.error.issues[0].message, values };

    await updateCourseListing(course.id, parsed.data);
    refresh();
    return { saved: true };
  } catch (error) {
    console.error("updateListingAction failed", error);
    return { error: "Une erreur est survenue. Réessaie dans un instant.", values };
  }
}
