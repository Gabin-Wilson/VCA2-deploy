import "server-only";

import { z } from "zod";

import { getCurrentAccount } from "@/lib/accounts/session";
import { generateSecretToken, hashToken } from "@/lib/security/tokens";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { CourseRow } from "@/lib/supabase/types";

const uuidSchema = z.uuid();

/**
 * Finds the course controlled by a teacher's admin token. Only the token hash
 * is stored, so a database leak does not hand out admin links. A course
 * attached to an account answers to its owner only: its admin link stops
 * working (ADR 0008).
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
    .is("owner_id", null)
    .maybeSingle();
  if (error) throw new Error(`Course lookup failed: ${error.message}`);
  return data;
}

/**
 * Finds a course owned by an account.
 *
 * @returns The course, or `null` when the id is malformed, unknown, or owned by someone else.
 * @throws If the database query fails.
 */
export async function findOwnedCourse(
  courseId: string,
  accountId: string,
): Promise<CourseRow | null> {
  if (!uuidSchema.safeParse(courseId).success) return null;
  const { data, error } = await getSupabaseAdmin()
    .from("courses")
    .select("*")
    .eq("id", courseId)
    .eq("owner_id", accountId)
    .maybeSingle();
  if (error) throw new Error(`Course lookup failed: ${error.message}`);
  return data;
}

/**
 * Resolves the credentials sent with an admin request: an admin token, or a
 * course id that the signed-in account must own (session cookie). Every
 * admin action and route calls it: the page having checked proves nothing.
 *
 * @returns The course, or `null` when the credentials grant no access.
 * @throws If a query fails.
 */
export async function resolveAdminCourse(credentials: {
  token?: string | null;
  courseId?: string | null;
}): Promise<CourseRow | null> {
  if (credentials.token) return findCourseByAdminToken(credentials.token);
  if (credentials.courseId) {
    const account = await getCurrentAccount();
    return account ? findOwnedCourse(credentials.courseId, account.id) : null;
  }
  return null;
}

/**
 * Attaches a course managed by its admin link to an account. The admin token
 * is replaced by a random one nobody knows, so the old link stops working
 * and the account becomes the only way in.
 *
 * @returns The claimed course, or `null` when the token matches no course without an owner.
 * @throws If a query fails.
 */
export async function claimCourse(token: string, accountId: string): Promise<CourseRow | null> {
  const course = await findCourseByAdminToken(token);
  if (!course) return null;
  const { data, error } = await getSupabaseAdmin()
    .from("courses")
    .update({ owner_id: accountId, admin_token_hash: hashToken(generateSecretToken()) })
    .eq("id", course.id)
    // Guards against two accounts claiming the same course at once.
    .is("owner_id", null)
    .select("*")
    .maybeSingle();
  if (error) throw new Error(`Course claim failed: ${error.message}`);
  return data;
}
