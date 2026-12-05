import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ClaimCourseForm } from "@/app/prof/claim-course-form";
import { buttonClasses } from "@/components/ui/button";
import { getCurrentAccount } from "@/lib/accounts/session";
import { SIGN_IN_PATH } from "@/lib/config/accounts";
import { getPublicConfig } from "@/lib/config/public";
import { findCourseByAdminToken } from "@/lib/courses/admin";

import { CopyField } from "./copy-field";
import { CourseAdmin } from "./course-admin";

/**
 * Teacher space of a course without an owner, reached through its secret
 * admin link (ADR 0002). Params are awaited inside Suspense so the shell can
 * render before the token is known.
 */
export default function AdminPage({ params }: PageProps<"/admin/[token]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-muted-foreground">Chargement du cours…</p>}>
        <AdminContent params={params} />
      </Suspense>
    </main>
  );
}

async function AdminContent({ params }: Pick<PageProps<"/admin/[token]">, "params">) {
  const { token } = await params;
  const course = await findCourseByAdminToken(token);
  if (!course) notFound();

  const appUrl = getPublicConfig().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const signedIn = (await getCurrentAccount()) !== null;

  return (
    <CourseAdmin
      course={course}
      access={{ kind: "token", token }}
      notice={
        <AdminLinkNotice adminUrl={`${appUrl}/admin/${token}`} token={token} signedIn={signedIn} />
      }
    />
  );
}

/** Warning about the secret admin link, and the offer to attach the course to an account. */
function AdminLinkNotice({
  adminUrl,
  token,
  signedIn,
}: {
  adminUrl: string;
  token: string;
  signedIn: boolean;
}) {
  return (
    <section
      aria-labelledby="admin-link-title"
      className="flex flex-col gap-3 rounded-xl border-2 border-warning bg-warning/10 p-4 sm:p-6"
    >
      <h2 id="admin-link-title" className="text-lg font-semibold text-warning">
        Garde ce lien secret : il donne le contrôle du cours
      </h2>
      <p>
        Ce cours n&apos;est rattaché à aucun compte : toute personne qui possède ce lien peut le
        modifier ou le publier. Enregistre-le en favori ou envoie-le-toi, tu ne pourras pas le
        retrouver ailleurs.
      </p>
      <CopyField id="admin-link" label="Lien d'administration" value={adminUrl} />
      <div className="flex flex-col gap-2 border-t border-warning/40 pt-3">
        <h3 className="font-semibold">Rattacher le cours à ton compte</h3>
        <p className="text-sm text-muted-foreground">
          Tu le retrouves dans « Mes cours » et tu peux le partager dans la bibliothèque. Ce lien
          cesse alors de fonctionner.
        </p>
        {signedIn ? (
          <ClaimCourseForm presetToken={token} />
        ) : (
          // The sign-in page does not get this URL: it would carry the token
          // into another page's address and history.
          <p className="text-sm">
            <Link href={SIGN_IN_PATH} className={buttonClasses({ variant: "secondary" })}>
              Se connecter
            </Link>{" "}
            puis colle ce lien dans « Mes cours ».
          </p>
        )}
      </div>
    </section>
  );
}
