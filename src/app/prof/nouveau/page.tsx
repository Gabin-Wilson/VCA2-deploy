import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Page } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { requireAccount } from "@/lib/accounts/session";
import { NEW_COURSE_PATH } from "@/lib/config/accounts";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";

import { NewCourseForm } from "./new-course-form";

export const metadata: Metadata = {
  title: "Créer un cours",
};

/** Names a new course, then opens its page. Needs a teacher account. */
export default function NewCoursePage() {
  return (
    <Page width="narrow" className="justify-center">
      <Link
        href={TEACHER_HOME_PATH}
        className="self-start text-sm font-bold text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        ← Mes cours
      </Link>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Créer un cours</h1>
      <Card className="flex flex-col gap-4">
        <p className="text-muted-foreground">
          Le cours est créé en brouillon et rangé dans « Mes cours ». Tu y déposes ensuite tes
          documents pour générer les questions.
        </p>
        <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
          <CourseForm />
        </Suspense>
      </Card>
    </Page>
  );
}

/** Sends signed-out visitors to the sign-in page, which brings them back here. */
async function CourseForm() {
  await requireAccount(NEW_COURSE_PATH);
  return <NewCourseForm />;
}
