import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

import { FavoriteButton } from "@/components/favorites/favorite-button";
import { CourseCover } from "@/components/illustrations/course-cover";
import { Page } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { getCurrentAccount } from "@/lib/accounts/session";
import { SIGN_IN_PATH } from "@/lib/config/accounts";
import {
  LIBRARY_LEVELS,
  LIBRARY_PATH,
  LIBRARY_SORTS,
  LIBRARY_SUBJECTS,
  MAX_LIBRARY_SEARCH_LENGTH,
} from "@/lib/config/library";
import {
  levelLabel,
  libraryFiltersSchema,
  libraryHref,
  subjectLabel,
  type LibraryFilters,
} from "@/lib/library/schemas";
import { listPublicCourses } from "@/lib/library/service";
import type { PublicCourseRow } from "@/lib/supabase/types";

import { ForkButton } from "./fork-button";

export const metadata: Metadata = {
  title: "Bibliothèque de cours",
  description: "Cours publics à jouer en mini-jeux ou à dupliquer pour sa classe.",
};

/**
 * Public course library (ADR 0009): search, filter by subject and level,
 * play a course, or duplicate it into one's own courses. Everything depending
 * on the request (filters, session) streams inside Suspense.
 */
export default function LibraryPage({ searchParams }: PageProps<"/bibliotheque">) {
  return (
    <Page>
      <h1 className="sr-only">Bibliothèque</h1>
      <Suspense fallback={<p className="text-muted-foreground">Chargement des cours…</p>}>
        <LibraryContent searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function LibraryContent({ searchParams }: Pick<PageProps<"/bibliotheque">, "searchParams">) {
  const filters = libraryFiltersSchema.parse(await searchParams);
  const account = await getCurrentAccount();
  const { courses, hasMore } = await listPublicCourses(filters, account?.id);
  const signInHref = `${SIGN_IN_PATH}?suite=${encodeURIComponent(libraryHref(LIBRARY_PATH, filters))}`;

  return (
    <>
      <Filters filters={filters} signedIn={account !== null} />

      {courses.length === 0 ? (
        <Card>
          <p className="text-muted-foreground">Aucun cours trouvé.</p>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id} className="flex">
              <CourseCard course={course} signedIn={account !== null} signInHref={signInHref} />
            </li>
          ))}
        </ul>
      )}

      <Pagination filters={filters} hasMore={hasMore} />
    </>
  );
}

/** Search form, submitted as GET so filters live in the URL and can be shared. */
function Filters({ filters, signedIn }: { filters: LibraryFilters; signedIn: boolean }) {
  return (
    <Card>
      <Form
        action={LIBRARY_PATH}
        className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]"
      >
        <div className="sm:col-span-2 lg:col-span-1">
          <Field label="Rechercher" htmlFor="library-q">
            <Input
              id="library-q"
              name="q"
              type="search"
              maxLength={MAX_LIBRARY_SEARCH_LENGTH}
              defaultValue={filters.q}
              placeholder="Titre du cours"
            />
          </Field>
        </div>
        <Field label="Matière" htmlFor="library-subject">
          <Select id="library-subject" name="matiere" defaultValue={filters.matiere ?? ""}>
            <option value="">Toutes</option>
            {LIBRARY_SUBJECTS.map((subject) => (
              <option key={subject.key} value={subject.key}>
                {subject.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Niveau" htmlFor="library-level">
          <Select id="library-level" name="niveau" defaultValue={filters.niveau ?? ""}>
            <option value="">Tous</option>
            {LIBRARY_LEVELS.map((level) => (
              <option key={level.key} value={level.key}>
                {level.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Trier par" htmlFor="library-sort">
          <Select id="library-sort" name="tri" defaultValue={filters.tri}>
            {LIBRARY_SORTS.map((sort) => (
              <option key={sort.key} value={sort.key}>
                {sort.label}
              </option>
            ))}
          </Select>
        </Field>
        {signedIn ? (
          <label className="flex min-h-12 items-center gap-2 font-semibold">
            <input
              type="checkbox"
              name="favoris"
              value="1"
              defaultChecked={filters.favoris}
              className="size-5 accent-primary"
            />
            Favoris
          </label>
        ) : null}
        <div className="sm:col-span-2 lg:col-span-1">
          <Button type="submit" className="min-h-12 w-full lg:w-auto">
            Filtrer
          </Button>
        </div>
      </Form>
    </Card>
  );
}

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count > 1 ? pluralForm : singular}`;
}

function CourseCard({
  course,
  signedIn,
  signInHref,
}: {
  course: PublicCourseRow;
  signedIn: boolean;
  signInHref: string;
}) {
  return (
    <Card className="flex w-full flex-col gap-3">
      <CourseCover coverPath={course.cover_path} subject={course.subject} />
      <div className="flex flex-wrap gap-2">
        <Badge>{subjectLabel(course.subject)}</Badge>
        <Badge>{levelLabel(course.level)}</Badge>
      </div>
      <h2 className="font-display text-lg font-semibold">{course.title}</h2>
      <p className="text-sm text-muted-foreground">Par {course.author_name}</p>
      <p className="text-sm text-muted-foreground">
        {plural(course.question_count, "question", "questions")} ·{" "}
        {plural(course.player_count, "joueur", "joueurs")} ·{" "}
        {plural(course.remix_count, "duplication", "duplications")}
      </p>
      <div className="mt-auto flex flex-col gap-2 pt-2">
        <div className="flex items-start gap-2">
          <Link
            href={`/c/${course.share_code}`}
            // The course page is cached: the prefetch carries it, so the click is instant.
            prefetch
            className={buttonClasses({ fullWidth: true })}
          >
            Jouer
          </Link>
          {signedIn ? (
            <FavoriteButton
              shareCode={course.share_code}
              courseTitle={course.title}
              initialFavorite={course.is_favorite}
            />
          ) : null}
        </div>
        {!course.allow_remix ? (
          <p className="text-center text-sm text-muted-foreground">
            Duplication désactivée par l&apos;auteur
          </p>
        ) : signedIn ? (
          <ForkButton sourceId={course.id} title={course.title} />
        ) : (
          <Link
            href={signInHref}
            className={buttonClasses({ variant: "secondary", fullWidth: true })}
          >
            Se connecter pour dupliquer
          </Link>
        )}
      </div>
    </Card>
  );
}

function Pagination({ filters, hasMore }: { filters: LibraryFilters; hasMore: boolean }) {
  if (filters.page === 1 && !hasMore) return null;
  return (
    <nav aria-label="Pages de la bibliothèque" className="flex justify-between gap-3">
      {filters.page > 1 ? (
        <Link
          href={libraryHref(LIBRARY_PATH, { ...filters, page: filters.page - 1 })}
          className={buttonClasses({ variant: "secondary" })}
        >
          Page précédente
        </Link>
      ) : (
        <span />
      )}
      {hasMore ? (
        <Link
          href={libraryHref(LIBRARY_PATH, { ...filters, page: filters.page + 1 })}
          className={buttonClasses({ variant: "secondary" })}
        >
          Page suivante
        </Link>
      ) : null}
    </nav>
  );
}
