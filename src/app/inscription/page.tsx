import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Page } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { safeNextPath } from "@/lib/accounts/schemas";
import { getCurrentAccount } from "@/lib/accounts/session";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";

import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = {
  title: "Créer un compte",
};

/** Sign-up. Playing never needs an account: a nickname is enough. */
export default function SignUpPage({ searchParams }: PageProps<"/inscription">) {
  return (
    <Page width="narrow" className="justify-center">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Créer un compte</h1>
      <p className="text-muted-foreground">
        Le compte garde tes cours et tes favoris au même endroit et te permet de partager et de
        dupliquer des cours dans la bibliothèque. Pour jouer, un pseudo suffit.
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <SignUpContent searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

/** Reads the request (session, `suite`) at request time. */
async function SignUpContent({ searchParams }: Pick<PageProps<"/inscription">, "searchParams">) {
  const { suite } = await searchParams;
  const next = safeNextPath(suite, TEACHER_HOME_PATH);
  if (await getCurrentAccount()) redirect(next);

  return (
    <>
      <Card className="flex flex-col gap-4">
        <SignUpForm next={next} />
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
