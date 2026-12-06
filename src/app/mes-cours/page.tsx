import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FavoriteButton } from "@/components/favorites/favorite-button";
import { CourseCover } from "@/components/illustrations/course-cover";
import { Page, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireAccount } from "@/lib/accounts/session";
import {
  COURSE_DELETED_PARAM,
  NEW_COURSE_PATH,
  ownedCoursePath,
  TEACHER_HOME_PATH,
} from "@/lib/config/accounts";
import { LIBRARY_PATH } from "@/lib/config/library";
import { canCreateCourses } from "@/lib/courses/teacher-access";
import { listFavoriteCourses } from "@/lib/favorites/service";
import { listOwnedCourses, type OwnedCourse } from "@/lib/courses/teacher";

export const metadata: Metadata = {
  title: "Mes cours",
  robots: { index: false, follow: false },
};

/** Course list: the account's courses, course creation and the library. */
export default function TeacherHomePage({ searchParams }: PageProps<"/mes-cours">) {
  return (
    <Page>
      <Suspense fallback={<p className="text-muted-foreground">Chargement de tes cours…</p>}>
        <TeacherHome searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function TeacherHome({ searchParams }: Pick<PageProps<"/mes-cours">, "searchParams">) {
  const account = await requireAccount(TEACHER_HOME_PATH);
  const [courses, favorites, params] = await Promise.all([
    listOwnedCourses(account.id),
    listFavoriteCourses(account.id),
    searchParams,
  ]);
  const canCreate = canCreateCourses(account);
  // Set by the delete action when it brings the user back here.
  const deleted = params[COURSE_DELETED_PARAM] !== undefined;

  return (
    <>
      <PageHeader
        title="Mes cours"
        actions={
          canCreate ? (
            <Link href={NEW_COURSE_PATH} className={buttonClasses({ size: "lg" })}>
              Créer un cours
            </Link>
          ) : undefined
        }
      />

      {deleted ? (
        <p role="status" className="rounded-md bg-success-soft px-4 py-3 font-bold text-success">
          Le cours a été supprimé.
        </p>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
        <section aria-labelledby="courses-title" className="flex min-w-0 flex-col gap-4">
          <h2 id="courses-title" className="font-display text-2xl font-semibold">
            {courses.length} cours
          </h2>
          {courses.length === 0 ? (
            <Card className="flex flex-col items-start gap-4">
              {canCreate ? (
                <>
                  <p className="text-muted-foreground">
                    Aucun cours pour l&apos;instant. Crée ton premier cours à partir de tes
                    documents, ou duplique un cours de la bibliothèque pour l&apos;adapter à ta
                    classe.
                  </p>
                  <Link href={NEW_COURSE_PATH} className={buttonClasses()}>
                    Créer un cours
                  </Link>
                </>
              ) : (
                <p className="text-muted-foreground">
                  Aucun cours pour l&apos;instant. Explore la bibliothèque ou retrouve tes favoris
                  ci-dessous. Un code d&apos;accès débloque la création de cours depuis la page «
                  Créer un cours ».
                </p>
              )}
            </Card>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {courses.map((course) => (
                <li key={course.id} className="flex">
                  <CourseRowCard course={course} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* lg:mt-12 = height of the "N cours" heading (text-2xl) + its gap, so the card lines up with the course cards. */}
        <aside className="flex flex-col gap-6 lg:mt-12">
          <Card className="flex flex-col gap-3">
            <h2 className="font-display text-xl font-semibold">Bibliothèque</h2>
            <p className="text-muted-foreground">
              Des cours partagés par d&apos;autres comptes, à dupliquer pour ta classe sans rien
              régénérer.
            </p>
            <Link
              href={LIBRARY_PATH}
              className={`${buttonClasses({ variant: "secondary" })} self-start`}
            >
              Explorer la bibliothèque
            </Link>
          </Card>
        </aside>

        <section
          id="favoris"
          aria-labelledby="favorites-title"
          className="flex min-w-0 scroll-mt-20 flex-col gap-4 lg:col-span-2"
        >
          <h2 id="favorites-title" className="font-display text-2xl font-semibold">
            Favoris
          </h2>
          {favorites.length === 0 ? (
            <p className="text-muted-foreground">
              Aucun favori. Étoile un cours pour le retrouver ici.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {favorites.map((course) => (
                <li
                  key={course.id}
                  className="relative flex flex-col gap-3 rounded-md border border-border bg-card p-5"
                >
                  <CourseCover coverPath={course.coverPath} subject={course.subject} />
                  <Link
                    href={`/c/${course.shareCode}`}
                    // The course page is cached: the prefetch carries it, so the click is instant.
                    prefetch
                    className="pr-12 font-display text-xl font-semibold after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {course.title}
                  </Link>
                  <FavoriteButton
                    shareCode={course.shareCode}
                    courseTitle={course.title}
                    initialFavorite
                    className="absolute right-3 bottom-3 z-10"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function CourseRowCard({ course }: { course: OwnedCourse }) {
  const published = course.status === "published";
  return (
    <Link
      href={ownedCoursePath(course.id)}
      className="flex w-full flex-col gap-3 rounded-md border border-border bg-card p-5 transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <CourseCover coverPath={course.cover_path} subject={course.subject} />
      <span className="font-display text-xl font-semibold">{course.title}</span>
      <span className="flex flex-wrap gap-2">
        <Badge tone={published ? "success" : "neutral"}>{published ? "Publié" : "Brouillon"}</Badge>
        <Badge tone={course.visibility === "public" ? "warning" : "neutral"}>
          {course.visibility === "public" ? "Bibliothèque" : "Privé"}
        </Badge>
        {course.forked_from ? <Badge>Copie</Badge> : null}
      </span>
    </Link>
  );
}
