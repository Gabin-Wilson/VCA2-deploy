import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Card } from "@/components/ui/card";
import { requireAccount } from "@/lib/accounts/session";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";

import { NewCourseForm } from "./new-course-form";

export const metadata: Metadata = {
  title: "Créer un cours",
};

/** Names a new course, then opens its page. Needs a teacher account. */
export default function NewCoursePage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <Link href={TEACHER_HOME_PATH} className="text-muted-foreground underline">
        Retour à mes cours
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight">Créer un cours</h1>
      <Card className="flex flex-col gap-4">
        <p className="text-muted-foreground">
          Le cours est créé en brouillon et rangé dans « Mes cours ». Tu y déposes ensuite tes
          documents pour générer les questions.
        </p>
        <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
          <CourseForm />
        </Suspense>
      </Card>
    </main>
  );
}

/** Sends signed-out visitors to the sign-in page, which brings them back here. */
async function CourseForm() {
  await requireAccount("/prof/nouveau");
  return <NewCourseForm />;
}
