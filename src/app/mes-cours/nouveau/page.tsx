import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Page } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { requireAccount } from "@/lib/accounts/session";
import { NEW_COURSE_PATH, TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { canCreateCourses } from "@/lib/courses/teacher-access";

import { NewCourseForm } from "./new-course-form";
import { UnlockForm } from "./unlock-form";

export const metadata: Metadata = {
  title: "Créer un cours",
};

/** Names a new course, then opens its page. Needs an account, unlocked by the access code. */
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
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <CourseForm />
      </Suspense>
    </Page>
  );
}

/**
 * Sends signed-out visitors to the sign-in page, which brings them back here,
 * and asks for the access code when the account cannot create courses yet.
 */
async function CourseForm() {
  const account = await requireAccount(NEW_COURSE_PATH);
  const unlocked = canCreateCourses(account);
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        {unlocked
          ? "Le cours est créé en brouillon et rangé dans « Mes cours ». Tu y déposes ensuite tes documents pour générer les questions."
          : "Pour créer et dupliquer des cours, saisis le code d'accès. Il n'est demandé qu'une fois."}
      </p>
      {unlocked ? <NewCourseForm /> : <UnlockForm />}
    </Card>
  );
}
