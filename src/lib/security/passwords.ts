import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

import { SCRYPT_KEY_BYTES, SCRYPT_PARAMS, SCRYPT_SALT_BYTES } from "@/lib/config/accounts";

/**
 * Password hashing with scrypt from `node:crypto` (ADR 0008). Server-side
 * only; like `tokens.ts`, it carries no `server-only` import so Vitest can
 * load it.
 *
 * Stored format: `scrypt$<N>$<r>$<p>$<salt>$<key>`, salt and key in
 * base64url. Each hash carries its own parameters, so raising the cost later
 * keeps old hashes verifiable.
 */

const PREFIX = "scrypt";

/** Highest cost accepted when reading a stored hash, so a corrupted row cannot stall the server. */
const MAX_ACCEPTED_N = 2 ** 20;

function deriveKey(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

/** Memory scrypt needs for these parameters, with headroom over Node's 32 MiB default. */
function maxmemFor(N: number, r: number): number {
  return 2 * 128 * N * r;
}

/**
 * Normalises a password before hashing: the same accented password typed on
 * two devices can arrive in different Unicode forms.
 */
function normalize(password: string): string {
  return password.normalize("NFC");
}

/**
 * Hashes a password with a fresh random salt.
 *
 * @returns The self-describing hash to store in `accounts.password_hash`.
 */
export async function hashPassword(password: string): Promise<string> {
  const { N, r, p } = SCRYPT_PARAMS;
  const salt = randomBytes(SCRYPT_SALT_BYTES);
  const key = await deriveKey(normalize(password), salt, SCRYPT_KEY_BYTES, {
    N,
    r,
    p,
    maxmem: maxmemFor(N, r),
  });
  return [PREFIX, N, r, p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

/**
 * Checks a password against a stored hash, in constant time.
 *
 * @returns `false` when the password does not match or the hash is malformed.
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== PREFIX) return false;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  if (![N, r, p].every((value) => Number.isSafeInteger(value) && value > 0) || N > MAX_ACCEPTED_N) {
    return false;
  }
  const salt = Buffer.from(parts[4], "base64url");
  const expected = Buffer.from(parts[5], "base64url");
  if (salt.length === 0 || expected.length === 0) return false;

  const key = await deriveKey(normalize(password), salt, expected.length, {
    N,
    r,
    p,
    maxmem: maxmemFor(N, r),
  });
  return timingSafeEqual(key, expected);
}
