import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Card } from "@/components/ui/card";
import { isTeacherCodeRequired } from "@/lib/courses/teacher-access";

import { NewCourseForm } from "./new-course-form";

export const metadata: Metadata = {
  title: "Créer un cours",
};

/** Teacher entry point: names a new course, then redirects to its admin page. */
export default function NewCoursePage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <Link href="/" className="text-muted-foreground underline">
        Retour à l&apos;accueil
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight">Créer un cours</h1>
      <Card className="flex flex-col gap-4">
        <p className="text-muted-foreground">
          Tu n&apos;as pas besoin de compte. Après la création, tu reçois un lien secret qui te
          permet de gérer le cours : garde-le précieusement.
        </p>
        <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
          <CourseForm />
        </Suspense>
      </Card>
    </main>
  );
}

/**
 * Reads the teacher code setting at request time (`connection()`): otherwise
 * the page would be prerendered at build time with the build's environment.
 */
async function CourseForm() {
  await connection();
  return <NewCourseForm requireTeacherCode={isTeacherCodeRequired()} />;
}
