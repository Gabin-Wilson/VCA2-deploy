import { parseEnv, publicEnvSchema, type PublicEnv } from "./env";

let cached: PublicEnv | undefined;

/**
 * Returns the browser-safe configuration, validated on first call.
 * Usable from server and client components.
 *
 * @throws {ConfigError} If a public variable is missing or invalid.
 */
export function getPublicConfig(): PublicEnv {
  // Each variable is referenced by its full name so Next.js can inline it
  // into the browser bundle; a dynamic lookup would be undefined there.
  cached ??= parseEnv(publicEnvSchema, {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
  return cached;
}
