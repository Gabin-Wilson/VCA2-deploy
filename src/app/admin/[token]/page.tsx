import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Page } from "@/components/layout/page";
import { getPublicConfig } from "@/lib/config/public";
import { findCourseByAdminToken } from "@/lib/courses/admin";
import { trimTrailingChars } from "@/lib/text";

import { CopyField } from "./copy-field";
import { CourseAdmin } from "./course-admin";

/**
 * Management page of a course without an owner, reached through its secret
 * admin link (ADR 0002). Params are awaited inside Suspense so the shell can
 * render before the token is known.
 */
export default function AdminPage({ params }: PageProps<"/admin/[token]">) {
  return (
    <Page width="wide">
      <Suspense fallback={<p className="text-muted-foreground">Chargement du cours…</p>}>
        <AdminContent params={params} />
      </Suspense>
    </Page>
  );
}

async function AdminContent({ params }: Pick<PageProps<"/admin/[token]">, "params">) {
  const { token } = await params;
  const course = await findCourseByAdminToken(token);
  if (!course) notFound();

  const appUrl = trimTrailingChars(getPublicConfig().NEXT_PUBLIC_APP_URL, "/");

  return (
    <CourseAdmin
      course={course}
      access={{ kind: "token", token }}
      notice={<AdminLinkNotice adminUrl={`${appUrl}/admin/${token}`} />}
    />
  );
}

/** Warning about the secret admin link. */
function AdminLinkNotice({ adminUrl }: { adminUrl: string }) {
  return (
    <section
      aria-labelledby="admin-link-title"
      className="flex flex-col gap-3 rounded-md border border-warning bg-warning-soft p-4 sm:p-6"
    >
      <h2 id="admin-link-title" className="font-display text-lg font-semibold text-warning">
        Garde ce lien secret : il donne le contrôle du cours
      </h2>
      <p>
        Ce cours n&apos;est rattaché à aucun compte : toute personne qui possède ce lien peut le
        modifier ou le publier. Enregistre-le en favori ou envoie-le-toi, tu ne pourras pas le
        retrouver ailleurs.
      </p>
      <CopyField id="admin-link" label="Lien d'administration" value={adminUrl} />
    </section>
  );
}
