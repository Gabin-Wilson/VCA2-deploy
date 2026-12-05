import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Card } from "@/components/ui/card";
import { safeNextPath } from "@/lib/accounts/schemas";
import { getCurrentAccount } from "@/lib/accounts/session";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { isTeacherCodeRequired } from "@/lib/courses/teacher-access";

import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = {
  title: "Créer un compte professeur",
};

/** Teacher sign-up. Students never need an account: they join with a nickname. */
export default function SignUpPage({ searchParams }: PageProps<"/inscription">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <Link href="/" className="text-muted-foreground underline">
        Retour à l&apos;accueil
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight">Créer un compte professeur</h1>
      <p className="text-muted-foreground">
        Le compte garde tous tes cours au même endroit et te permet de partager et de dupliquer des
        cours dans la bibliothèque. Les élèves, eux, n&apos;ont pas besoin de compte.
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <SignUpContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** Reads the request (session, `suite`, teacher code setting) at request time. */
async function SignUpContent({ searchParams }: Pick<PageProps<"/inscription">, "searchParams">) {
  const { suite } = await searchParams;
  const next = safeNextPath(suite, TEACHER_HOME_PATH);
  if (await getCurrentAccount()) redirect(next);

  return (
    <>
      <Card className="flex flex-col gap-4">
        <SignUpForm next={next} requireTeacherCode={isTeacherCodeRequired()} />
      </Card>
      <p className="text-muted-foreground">
        Déjà un compte ?{" "}
        <Link
          href={`/connexion?suite=${encodeURIComponent(next)}`}
          className="font-medium text-foreground underline"
        >
          Se connecter
        </Link>
      </p>
    </>
  );
}
