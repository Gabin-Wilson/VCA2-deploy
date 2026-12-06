import { z } from "zod";

import { normalizeShareCode } from "@/lib/security/tokens";

/**
 * Validates a favorite toggle. A favorite is identified by the share code,
 * never by the course id, which is not meant to be public.
 */
export const favoriteToggleSchema = z.object({
  shareCode: z
    .string()
    .transform(normalizeShareCode)
    .pipe(z.string().min(1, "Code de cours invalide.")),
  favorite: z.boolean(),
});

/** Validated favorite toggle. */
export type FavoriteToggle = z.infer<typeof favoriteToggleSchema>;
