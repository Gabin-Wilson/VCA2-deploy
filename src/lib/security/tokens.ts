import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

import { SECRET_TOKEN_BYTES, SHARE_CODE_ALPHABET, SHARE_CODE_LENGTH } from "@/lib/config/access";

/**
 * Token and share code helpers. Server-side only: it relies on `node:crypto`
 * and must not be imported from browser code. It carries no `server-only`
 * import because that guard throws under Vitest, which would block the tests.
 */

/**
 * Generates an unguessable secret (admin or player token): 256 random bits,
 * base64url encoded so it is safe in a URL. Store only its hash.
 */
export function generateSecretToken(): string {
  return randomBytes(SECRET_TOKEN_BYTES).toString("base64url");
}

/**
 * Hashes a token for storage and lookup. SHA-256 without a salt is enough
 * because the input is already high-entropy random, not a password.
 *
 * @returns The hash as lowercase hexadecimal.
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Generates a short public code a student can type. Each character is drawn
 * uniformly with `randomInt`, so there is no modulo bias.
 */
export function generateShareCode(): string {
  let code = "";
  for (let i = 0; i < SHARE_CODE_LENGTH; i += 1) {
    code += SHARE_CODE_ALPHABET[randomInt(SHARE_CODE_ALPHABET.length)];
  }
  return code;
}

/** Normalizes user input before looking up a share code: trims and uppercases. */
export function normalizeShareCode(input: string): string {
  return input.trim().toUpperCase();
}

/**
 * Compares two secrets in constant time. Both are hashed first, so the
 * comparison works on equal-length digests and neither the length nor the
 * leading characters of the expected secret leak through response timing.
 */
export function secretsMatch(input: string, expected: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(input), digest(expected));
}
