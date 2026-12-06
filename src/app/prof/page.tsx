import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Page, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireAccount } from "@/lib/accounts/session";
import { COURSE_DELETED_PARAM, NEW_COURSE_PATH, TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { LIBRARY_PATH } from "@/lib/config/library";
import { listOwnedCourses, type OwnedCourse } from "@/lib/courses/teacher";

import { signOutAction } from "./actions";
import { ClaimCourseForm } from "./claim-course-form";

export const metadata: Metadata = {
  title: "Mes cours",
  robots: { index: false, follow: false },
};

/** Teacher dashboard: the account's courses, course creation, library, old admin links. */
export default function TeacherHomePage({ searchParams }: PageProps<"/prof">) {
  return (
    <Page>
      <Suspense fallback={<p className="text-muted-foreground">Chargement de tes cours…</p>}>
        <TeacherHome searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function TeacherHome({ searchParams }: Pick<PageProps<"/prof">, "searchParams">) {
  const account = await requireAccount(TEACHER_HOME_PATH);
  const [courses, params] = await Promise.all([listOwnedCourses(account.id), searchParams]);
  // Set by the delete action when it brings the teacher back here.
  const deleted = params[COURSE_DELETED_PARAM] !== undefined;

  return (
    <>
      <PageHeader
        title="Mes cours"
        description={`Connecté en tant que ${account.displayName}`}
        actions={
          <>
            <Link href={NEW_COURSE_PATH} className={buttonClasses({ size: "lg" })}>
              Créer un cours
            </Link>
            <form action={signOutAction}>
              <Button type="submit" variant="ghost" size="lg">
                Se déconnecter
              </Button>
            </form>
          </>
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
              <p className="text-muted-foreground">
                Aucun cours pour l&apos;instant. Crée ton premier cours à partir de tes documents,
                ou duplique un cours de la bibliothèque pour l&apos;adapter à ta classe.
              </p>
              <Link href={NEW_COURSE_PATH} className={buttonClasses()}>
                Créer un cours
              </Link>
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

        <aside className="flex flex-col gap-6">
          <Card className="flex flex-col gap-3">
            <h2 className="font-display text-xl font-semibold">Bibliothèque</h2>
            <p className="text-muted-foreground">
              Des cours partagés par d&apos;autres professeurs, à dupliquer pour ta classe sans rien
              régénérer.
            </p>
            <Link
              href={LIBRARY_PATH}
              className={`${buttonClasses({ variant: "secondary" })} self-start`}
            >
              Explorer la bibliothèque
            </Link>
          </Card>
          <section aria-labelledby="claim-title">
            <Card className="flex flex-col gap-3">
              <h2 id="claim-title" className="font-display text-xl font-semibold">
                Rattacher un ancien cours
              </h2>
              <p className="text-muted-foreground">
                Tu as créé un cours avec un lien d&apos;administration, avant les comptes ? Colle ce
                lien pour retrouver le cours ici. L&apos;ancien lien cesse alors de fonctionner.
              </p>
              <ClaimCourseForm />
            </Card>
          </section>
        </aside>
      </div>
    </>
  );
}

function CourseRowCard({ course }: { course: OwnedCourse }) {
  const published = course.status === "published";
  return (
    <Link
      href={`/prof/cours/${course.id}`}
      className="flex w-full flex-col gap-3 rounded-md border border-border bg-card p-5 transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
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
