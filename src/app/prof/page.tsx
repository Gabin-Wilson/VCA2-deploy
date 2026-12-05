import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireAccount } from "@/lib/accounts/session";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { LIBRARY_PATH } from "@/lib/config/library";
import { listOwnedCourses, type OwnedCourse } from "@/lib/courses/teacher";

import { signOutAction } from "./actions";
import { ClaimCourseForm } from "./claim-course-form";

export const metadata: Metadata = {
  title: "Mes cours",
  robots: { index: false, follow: false },
};

/** Teacher dashboard: the account's courses, course creation, library, old admin links. */
export default function TeacherHomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-muted-foreground">Chargement de tes cours…</p>}>
        <TeacherHome />
      </Suspense>
    </main>
  );
}

async function TeacherHome() {
  const account = await requireAccount(TEACHER_HOME_PATH);
  const courses = await listOwnedCourses(account.id);

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">Mes cours</h1>
          <p className="text-muted-foreground">Connecté en tant que {account.displayName}</p>
        </div>
        <form action={signOutAction}>
          <Button type="submit" variant="ghost">
            Se déconnecter
          </Button>
        </form>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/prof/nouveau" className={buttonClasses({ size: "lg", fullWidth: true })}>
          Créer un cours
        </Link>
        <Link
          href={LIBRARY_PATH}
          className={buttonClasses({ variant: "secondary", size: "lg", fullWidth: true })}
        >
          Explorer la bibliothèque
        </Link>
      </div>

      <section aria-labelledby="courses-title" className="flex flex-col gap-3">
        <h2 id="courses-title" className="text-xl font-semibold">
          Mes cours ({courses.length})
        </h2>
        {courses.length === 0 ? (
          <Card>
            <p className="text-muted-foreground">
              Aucun cours pour l&apos;instant. Crée ton premier cours à partir de tes documents, ou
              duplique un cours de la bibliothèque pour l&apos;adapter à ta classe.
            </p>
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {courses.map((course) => (
              <li key={course.id}>
                <CourseRowCard course={course} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="claim-title" className="flex flex-col gap-3">
        <h2 id="claim-title" className="text-xl font-semibold">
          Rattacher un ancien cours
        </h2>
        <Card className="flex flex-col gap-3">
          <p className="text-muted-foreground">
            Tu as créé un cours avec un lien d&apos;administration, avant les comptes ? Colle ce
            lien pour retrouver le cours ici. L&apos;ancien lien cesse alors de fonctionner.
          </p>
          <ClaimCourseForm />
        </Card>
      </section>
    </>
  );
}

function CourseRowCard({ course }: { course: OwnedCourse }) {
  const published = course.status === "published";
  return (
    <Link
      href={`/prof/cours/${course.id}`}
      className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary sm:p-5"
    >
      <span className="text-lg font-semibold">{course.title}</span>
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
