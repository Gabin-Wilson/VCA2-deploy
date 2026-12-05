import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LessonContent } from "@/components/lessons/lesson-content";
import { buttonClasses } from "@/components/ui/button";
import { lessonIdSchema } from "@/lib/lessons/schemas";
import { listLessons } from "@/lib/lessons/service";
import { getPublishedCourseByShareCode } from "@/lib/play/service";

/** One lesson ("notion") of a published course, with links to the previous and next ones. */
export default function LessonPage({ params }: PageProps<"/c/[shareCode]/cours/[lessonId]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-muted-foreground">Chargement de la fiche…</p>}>
        <LessonPageContent params={params} />
      </Suspense>
    </main>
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

  const lessons = await listLessons(course.id);
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  if (index === -1) notFound();
  const lesson = lessons[index];
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const base = `/c/${course.share_code}/cours`;

  return (
    <>
      <Link href={base} className="text-sm font-medium text-primary underline underline-offset-4">
        ← Toutes les notions
      </Link>
      <p className="text-sm font-medium text-muted-foreground">
        {course.title} · Notion {index + 1}/{lessons.length}
      </p>
      <LessonContent lesson={lesson} titleAs="h1" />

      <nav aria-label="Autres notions" className="grid grid-cols-2 gap-3">
        {previous ? (
          <Link
            href={`${base}/${previous.id}`}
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
            className={buttonClasses({ variant: "secondary", fullWidth: true })}
          >
            Suivante →
          </Link>
        ) : null}
      </nav>

      <Link
        href={`/c/${course.share_code}`}
        className={buttonClasses({ size: "lg", fullWidth: true })}
      >
        Jouer
      </Link>
    </>
  );
}
