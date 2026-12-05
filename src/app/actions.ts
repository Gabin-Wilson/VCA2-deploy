"use server";

import { redirect } from "next/navigation";

import { normalizeShareCode } from "@/lib/security/tokens";

/**
 * Sends a student to the course page matching the typed share code. The code
 * is normalised (trimmed, uppercased) so lowercase input still works; an
 * unknown code ends on the course page's not-found screen.
 */
export async function joinCourse(formData: FormData): Promise<void> {
  const raw = formData.get("code");
  const code = typeof raw === "string" ? normalizeShareCode(raw) : "";
  redirect(code ? `/c/${encodeURIComponent(code)}` : "/");
}
