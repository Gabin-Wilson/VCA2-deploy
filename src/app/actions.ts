"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentAccount } from "@/lib/accounts/session";
import { favoriteToggleSchema } from "@/lib/favorites/schemas";
import { setFavorite } from "@/lib/favorites/service";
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

/** Result of {@link toggleFavoriteAction}: the new state, or a French message safe to show. */
export type ToggleFavoriteResult = { ok: true; favorite: boolean } | { ok: false; error: string };

/**
 * Adds or removes a course from the favorites of the signed-in account, then
 * refreshes the current route so every star and list shows the new state.
 * Expected failures come back as a message instead of throwing.
 */
export async function toggleFavoriteAction(
  shareCode: string,
  favorite: boolean,
): Promise<ToggleFavoriteResult> {
  const account = await getCurrentAccount();
  if (!account) return { ok: false, error: "Connecte-toi pour utiliser les favoris." };
  const parsed = favoriteToggleSchema.safeParse({ shareCode, favorite });
  if (!parsed.success) return { ok: false, error: "Cours introuvable." };
  try {
    const result = await setFavorite(account.id, parsed.data.shareCode, parsed.data.favorite);
    if (result === "not-found") return { ok: false, error: "Cours introuvable." };
  } catch {
    return { ok: false, error: "Impossible de mettre à jour les favoris. Réessaie." };
  }
  refresh();
  return { ok: true, favorite: parsed.data.favorite };
}
