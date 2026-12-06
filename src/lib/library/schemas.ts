import { z } from "zod";

import {
  LIBRARY_LEVELS,
  LIBRARY_SORTS,
  LIBRARY_SUBJECTS,
  MAX_COURSE_DESCRIPTION_LENGTH,
  MAX_LIBRARY_SEARCH_LENGTH,
} from "@/lib/config/library";

/** Key of a library subject. */
export type SubjectKey = (typeof LIBRARY_SUBJECTS)[number]["key"];
/** Key of a library level. */
export type LevelKey = (typeof LIBRARY_LEVELS)[number]["key"];
/** Key of a library sort. */
export type SortKey = (typeof LIBRARY_SORTS)[number]["key"];

const SUBJECT_KEYS = LIBRARY_SUBJECTS.map((subject) => subject.key) as [
  SubjectKey,
  ...SubjectKey[],
];
const LEVEL_KEYS = LIBRARY_LEVELS.map((level) => level.key) as [LevelKey, ...LevelKey[]];
const SORT_KEYS = LIBRARY_SORTS.map((sort) => sort.key) as [SortKey, ...SortKey[]];

/** Search parameters can repeat (`?q=a&q=b`): keep the first value. */
const firstValue = (value: unknown) => (Array.isArray(value) ? value[0] : value);
/** An empty form field means « no value ». */
const emptyAsUndefined = (value: unknown) => {
  const first = firstValue(value);
  return first === "" ? undefined : first;
};

/**
 * Reads the library page's search parameters. Invalid values fall back to
 * the defaults instead of failing: they come from a URL anyone can edit.
 */
export const libraryFiltersSchema = z.object({
  q: z
    .preprocess(firstValue, z.string())
    .transform((value) => value.trim().slice(0, MAX_LIBRARY_SEARCH_LENGTH))
    .catch(""),
  matiere: z.preprocess(emptyAsUndefined, z.enum(SUBJECT_KEYS).optional()).catch(undefined),
  niveau: z.preprocess(emptyAsUndefined, z.enum(LEVEL_KEYS).optional()).catch(undefined),
  tri: z.preprocess(emptyAsUndefined, z.enum(SORT_KEYS)).catch(SORT_KEYS[0]),
  page: z.preprocess(firstValue, z.coerce.number().int().min(1).max(1000)).catch(1),
  // `?favoris=1` only; anything else means « all courses ».
  favoris: z
    .preprocess(
      firstValue,
      z.literal("1").transform(() => true),
    )
    .catch(false),
});

/** Validated library filters. */
export type LibraryFilters = z.infer<typeof libraryFiltersSchema>;

/**
 * Validates the library settings of a course, sent by its owner. A public
 * course needs a subject and a level (database check
 * `courses_public_needs_listing`). Messages are shown as is.
 */
export const listingSettingsSchema = z
  .object({
    visibility: z.enum(["private", "public"], "Visibilité invalide."),
    subject: z.preprocess(emptyAsUndefined, z.enum(SUBJECT_KEYS, "Matière invalide.").optional()),
    level: z.preprocess(emptyAsUndefined, z.enum(LEVEL_KEYS, "Niveau invalide.").optional()),
    description: z
      .string()
      .trim()
      .max(
        MAX_COURSE_DESCRIPTION_LENGTH,
        `La description ne doit pas dépasser ${MAX_COURSE_DESCRIPTION_LENGTH} caractères.`,
      ),
    allowRemix: z.boolean(),
  })
  .superRefine((settings, context) => {
    if (settings.visibility !== "public") return;
    if (!settings.subject) {
      context.addIssue({ code: "custom", path: ["subject"], message: "Choisis une matière." });
    }
    if (!settings.level) {
      context.addIssue({ code: "custom", path: ["level"], message: "Choisis un niveau." });
    }
  });

/** Validated library settings of a course. */
export type ListingSettings = z.infer<typeof listingSettingsSchema>;

/**
 * Escapes the ILIKE wildcards of a search text, so `%` or `_` typed by a
 * visitor match themselves (`list_public_courses` uses the default `\` escape).
 */
export function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, (character) => `\\${character}`);
}

/** French label of a subject key; the key itself when unknown (removed from the list). */
export function subjectLabel(key: string): string {
  return LIBRARY_SUBJECTS.find((subject) => subject.key === key)?.label ?? key;
}

/** French label of a level key; the key itself when unknown (removed from the list). */
export function levelLabel(key: string): string {
  return LIBRARY_LEVELS.find((level) => level.key === key)?.label ?? key;
}

/**
 * Builds a library URL for the given filters, leaving out default values so
 * links stay short. Used by the pagination links.
 *
 * @param path - Path of the library page.
 */
export function libraryHref(path: string, filters: LibraryFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.matiere) params.set("matiere", filters.matiere);
  if (filters.niveau) params.set("niveau", filters.niveau);
  if (filters.tri !== SORT_KEYS[0]) params.set("tri", filters.tri);
  if (filters.favoris) params.set("favoris", "1");
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}
