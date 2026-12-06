import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LessonContent } from "@/components/lessons/lesson-content";
import { Page } from "@/components/layout/page";
import { DownloadIcon } from "@/components/lessons/download-icon";
import { buttonClasses } from "@/components/ui/button";
import { lessonIdSchema } from "@/lib/lessons/schemas";
import { getPublishedCourseByShareCode, listCourseLessons } from "@/lib/courses/public";

/** One lesson ("notion") of a published course, with links to the previous and next ones. */
export default function LessonPage({ params }: PageProps<"/c/[shareCode]/cours/[lessonId]">) {
  return (
    <Page width="reading">
      <Suspense fallback={<p className="text-muted-foreground">Chargement de la fiche…</p>}>
        <LessonPageContent params={params} />
      </Suspense>
    </Page>
  );
}

async function LessonPageContent({
  params,
}: Pick<PageProps<"/c/[shareCode]/cours/[lessonId]">, "params">) {
  const { shareCode, lessonId } = await params;
  // A malformed id would be a database error, not a missing page.
  if (!lessonIdSchema.safeParse(lessonId).success) notFound();
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();

  const lessons = await listCourseLessons(course.id);
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  if (index === -1) notFound();
  const lesson = lessons[index];
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const base = `/c/${course.share_code}/cours`;

  return (
    <>
      <p className="text-sm font-bold text-muted-foreground">
        <Link href={base} className="underline underline-offset-4 hover:text-foreground">
          ← Toutes les notions
        </Link>{" "}
        · {course.title} · Notion {index + 1}/{lessons.length}
      </p>
      <LessonContent lesson={lesson} titleAs="h1" />

      <Link
        href={`${base}/${lesson.id}/fiche`}
        className={`${buttonClasses({ variant: "secondary" })} self-start`}
      >
        <DownloadIcon />
        Télécharger la fiche (PDF)
      </Link>

      <nav aria-label="Autres notions" className="grid grid-cols-2 gap-3">
        {previous ? (
          <Link
            href={`${base}/${previous.id}`}
            prefetch
            className={buttonClasses({ variant: "secondary", fullWidth: true })}
          >
            ← Précédente
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`${base}/${next.id}`}
            prefetch
            className={buttonClasses({ variant: "secondary", fullWidth: true })}
          >
            Suivante →
          </Link>
        ) : null}
      </nav>

      <Link href={`/c/${course.share_code}`} className={buttonClasses({ size: "lg" })}>
        Jouer
      </Link>
    </>
  );
}
