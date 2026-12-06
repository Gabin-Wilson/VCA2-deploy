/**
 * Settings for the public course library (ADR 0009): subjects, levels,
 * listing size. The database stores the keys only, so these lists can change
 * without a migration; keep existing keys when renaming a label.
 */

/** Subjects a public course can be filed under, key and French label. */
export const LIBRARY_SUBJECTS = [
  { key: "maths", label: "Mathématiques" },
  { key: "francais", label: "Français" },
  { key: "histoire-geo", label: "Histoire-géographie" },
  { key: "svt", label: "SVT" },
  { key: "physique-chimie", label: "Physique-chimie" },
  { key: "anglais", label: "Anglais" },
  { key: "langues", label: "Autres langues" },
  { key: "philosophie", label: "Philosophie" },
  { key: "ses", label: "SES" },
  { key: "informatique", label: "Informatique" },
  { key: "arts", label: "Arts" },
  { key: "culture-generale", label: "Culture générale" },
  { key: "autre", label: "Autre" },
] as const;

/** School levels a public course can target, key and French label. */
export const LIBRARY_LEVELS = [
  { key: "primaire", label: "Primaire" },
  { key: "college", label: "Collège" },
  { key: "lycee", label: "Lycée" },
  { key: "superieur", label: "Supérieur" },
  { key: "tous", label: "Tous niveaux" },
] as const;

/** Ways to sort the library, key and French label. The first is the default. */
export const LIBRARY_SORTS = [
  { key: "popular", label: "Les plus joués" },
  { key: "recent", label: "Les plus récents" },
] as const;

/** Courses shown per page of the library. */
export const LIBRARY_PAGE_SIZE = 24;

/** Longest search text, in characters. */
export const MAX_LIBRARY_SEARCH_LENGTH = 100;

/** Longest course description, in characters (matches the `courses.description` check). */
export const MAX_COURSE_DESCRIPTION_LENGTH = 500;

/** Most favorites listed at once (account page). */
export const MAX_FAVORITES_LISTED = 100;

/** Path of the library page. */
export const LIBRARY_PATH = "/bibliotheque";
