import Link from "next/link";

import { Page } from "@/components/layout/page";
import { buttonClasses } from "@/components/ui/button";

/** Friendly page shown when a course link is wrong or the course is not published yet. */
export default function CourseNotFound() {
  return (
    <Page width="narrow" className="justify-center">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Cours introuvable</h1>
      <p className="text-lg leading-8 text-muted-foreground">
        Ce lien ne mène à aucun cours ouvert. Vérifie le code auprès de la personne qui te l&apos;a
        donné : le cours n&apos;est peut-être pas encore publié.
      </p>
      <Link href="/" className={buttonClasses({ size: "lg", fullWidth: true })}>
        Retour à l&apos;accueil
      </Link>
    </Page>
  );
}
