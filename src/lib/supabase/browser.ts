import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getPublicConfig } from "@/lib/config/public";

import type { Database } from "./types";

let cached: SupabaseClient<Database> | undefined;

/**
 * Returns the browser Supabase client, built with the publishable key.
 * Read-only use: leaderboard reads (`scores`) and Realtime subscriptions,
 * plus signed document uploads. Never write to tables from here: row level
 * security denies it and the architecture forbids it.
 *
 * @throws {ConfigError} If the public Supabase variables are missing.
 */
export function getSupabaseBrowser(): SupabaseClient<Database> {
  if (!cached) {
    const config = getPublicConfig();
    cached = createClient<Database>(
      config.NEXT_PUBLIC_SUPABASE_URL,
      config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      // No accounts (ADR 0002): nothing to persist.
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return cached;
}
