/**
 * Whether an account may put a course in its favorites: a published course,
 * or one of its own (a draft included, so an author can pin their work).
 * Removing a favorite is always allowed and does not go through this rule.
 */
export function canFavorite(
  course: { status: string; owner_id: string | null },
  accountId: string,
): boolean {
  return course.status === "published" || course.owner_id === accountId;
}
