import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";

/** Friendly page shown when a course link is wrong or the course is not published yet. */
export default function CourseNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Cours introuvable</h1>
      <p className="text-lg leading-8 text-muted-foreground">
        Ce lien ne mène à aucun cours ouvert. Vérifie le code auprès de ton professeur : le cours
        n&apos;est peut-être pas encore publié.
      </p>
      <Link href="/" className={buttonClasses({ size: "lg", fullWidth: true })}>
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
