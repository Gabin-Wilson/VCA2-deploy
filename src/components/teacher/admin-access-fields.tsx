import { ADMIN_ACCESS_FIELDS, type AdminAccess } from "@/lib/courses/admin-access";

/**
 * Hidden form field carrying the teacher's {@link AdminAccess} to an admin
 * server action, which checks it again.
 */
export function AdminAccessFields({ access }: { access: AdminAccess }) {
  return access.kind === "token" ? (
    <input type="hidden" name={ADMIN_ACCESS_FIELDS.token} value={access.token} />
  ) : (
    <input type="hidden" name={ADMIN_ACCESS_FIELDS.courseId} value={access.courseId} />
  );
}
