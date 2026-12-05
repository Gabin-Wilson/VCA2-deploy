import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCourseOverview, listLessons } from "@/lib/lessons/service";
import { getPublishedCourseByShareCode } from "@/lib/play/service";

/**
 * Course menu of a published course: the overview, then every lesson
 * ("notion") in reading order. Open to anyone with the link, joined or not:
 * lessons hold course content, never answers.
 */
export default function CourseLessonsPage({ params }: PageProps<"/c/[shareCode]/cours">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-muted-foreground">Chargement du cours…</p>}>
        <CourseLessonsContent params={params} />
      </Suspense>
    </main>
  );
}

async function CourseLessonsContent({ params }: Pick<PageProps<"/c/[shareCode]/cours">, "params">) {
  const { shareCode } = await params;
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();
  const [lessons, overview] = await Promise.all([
    listLessons(course.id),
    getCourseOverview(course.id),
  ]);
  const home = `/c/${course.share_code}`;

  return (
    <>
      <Link href={home} className="text-sm font-medium text-primary underline underline-offset-4">
        ← Retour aux jeux
      </Link>
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">Cours</p>
        <h1 className="text-3xl font-semibold tracking-tight">{course.title}</h1>
      </header>

      {overview ? (
        <Card className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Synthèse</h2>
          <p className="whitespace-pre-line leading-7">{overview}</p>
        </Card>
      ) : null}

      <section aria-labelledby="lessons-title" className="flex flex-col gap-3">
        <h2 id="lessons-title" className="text-xl font-semibold">
          Notions ({lessons.length})
        </h2>
        {lessons.length === 0 ? (
          <p className="text-muted-foreground">
            Ce cours n&apos;a pas encore de fiches. Les explications restent visibles après chaque
            réponse dans les jeux.
          </p>
        ) : (
          <ol className="flex flex-col gap-3">
            {lessons.map((lesson, index) => (
              <li key={lesson.id}>
                <Link
                  href={`${home}/cours/${lesson.id}`}
                  className="flex gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary"
                  >
                    {index + 1}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-semibold">{lesson.title}</span>
                    <span className="line-clamp-2 text-sm text-muted-foreground">
                      {lesson.summary}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Link href={home} className={buttonClasses({ size: "lg", fullWidth: true })}>
        Jouer
      </Link>
    </>
  );
}
