import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Page } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { safeNextPath } from "@/lib/accounts/schemas";
import { getCurrentAccount } from "@/lib/accounts/session";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";

import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Connexion",
};

/**
 * Teacher sign-in. The `suite` parameter names the page to return to; it is
 * read inside Suspense, like the session.
 */
export default function SignInPage({ searchParams }: PageProps<"/connexion">) {
  return (
    <Page width="narrow" className="justify-center">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Connexion professeur</h1>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function SignInContent({ searchParams }: Pick<PageProps<"/connexion">, "searchParams">) {
  const { suite } = await searchParams;
  const next = safeNextPath(suite, TEACHER_HOME_PATH);
  if (await getCurrentAccount()) redirect(next);

  return (
    <>
      <Card className="flex flex-col gap-4">
        <SignInForm next={next} />
      </Card>
      <p className="text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link
          href={`/inscription?suite=${encodeURIComponent(next)}`}
          className="font-medium text-foreground underline"
        >
          Créer un compte professeur
        </Link>
      </p>
    </>
  );
}
