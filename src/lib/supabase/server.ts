import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getServerConfig } from "@/lib/config/server";

import type { Database } from "./types";

let cached: SupabaseClient<Database> | undefined;

/**
 * Returns the Supabase client holding the secret key, which bypasses row
 * level security. Server code only: this is the single place where the
 * browser-forbidden key is used, and the `server-only` import makes any
 * browser import fail the build.
 *
 * @throws {ConfigError} If the Supabase variables are missing.
 */
export function getSupabaseAdmin(): SupabaseClient<Database> {
  if (!cached) {
    const config = getServerConfig();
    cached = createClient<Database>(config.NEXT_PUBLIC_SUPABASE_URL, config.SUPABASE_SECRET_KEY, {
      // Stateless server client: no user session to store or refresh.
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}
