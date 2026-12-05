import { timingSafeEqual } from "node:crypto";

import { hashToken } from "@/lib/security/tokens";

/**
 * Tells whether a player token matches the stored hash, in constant time so
 * response timing does not leak how many leading characters were right.
 */
export function isPlayerTokenValid(token: string, storedHash: string): boolean {
  const candidate = Buffer.from(hashToken(token));
  const stored = Buffer.from(storedHash);
  // timingSafeEqual throws on different lengths.
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}
