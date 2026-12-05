import "server-only";

import { hashToken } from "@/lib/security/tokens";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { CourseRow } from "@/lib/supabase/types";

/**
 * Finds the course controlled by a teacher's admin token. Only the token hash
 * is stored, so a database leak does not hand out admin links.
 *
 * @param token - Raw token from the admin link.
 * @returns The course, or `null` when the token matches none.
 * @throws If the database query fails.
 */
export async function findCourseByAdminToken(token: string): Promise<CourseRow | null> {
  if (!token) return null;
  const { data, error } = await getSupabaseAdmin()
    .from("courses")
    .select("*")
    .eq("admin_token_hash", hashToken(token))
    .maybeSingle();
  if (error) throw new Error(`Course lookup failed: ${error.message}`);
  return data;
}
