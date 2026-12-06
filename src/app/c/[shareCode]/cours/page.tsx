import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Page, PageHeader } from "@/components/layout/page";
import { DownloadIcon } from "@/components/lessons/download-icon";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getPublishedCourseByShareCode, listCourseLessons } from "@/lib/courses/public";

/**
 * Course menu of a published course: the overview, then every lesson
 * ("notion") in reading order. Open to anyone with the link, joined or not:
 * lessons hold course content, never answers.
 */
export default function CourseLessonsPage({ params }: PageProps<"/c/[shareCode]/cours">) {
  return (
    <Page>
      <Suspense fallback={<p className="text-muted-foreground">Chargement du cours…</p>}>
        <CourseLessonsContent params={params} />
      </Suspense>
    </Page>
  );
}

async function CourseLessonsContent({ params }: Pick<PageProps<"/c/[shareCode]/cours">, "params">) {
  const { shareCode } = await params;
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();
  const lessons = await listCourseLessons(course.id);
  const { overview } = course;
  const home = `/c/${course.share_code}`;

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href={home} className="underline underline-offset-4 hover:text-foreground">
            ← Retour aux jeux
          </Link>
        }
        title={course.title}
        description="Les notions du cours, à relire avant de jouer ou après une erreur."
        actions={
          <>
            {lessons.length > 0 ? (
              <Link
                href={`${home}/cours/fiches`}
                className={buttonClasses({ variant: "secondary", size: "lg" })}
              >
                <DownloadIcon />
                Toutes les fiches (PDF)
              </Link>
            ) : null}
            <Link href={home} className={buttonClasses({ size: "lg" })}>
              Jouer
            </Link>
          </>
        }
      />

      {overview ? (
        <Card className="flex max-w-4xl flex-col gap-2">
          <h2 className="font-display text-xl font-semibold">Synthèse</h2>
          <p className="whitespace-pre-line text-lg leading-8">{overview}</p>
        </Card>
      ) : null}

      <section aria-labelledby="lessons-title" className="flex flex-col gap-3">
        <h2 id="lessons-title" className="font-display text-2xl font-semibold">
          Notions ({lessons.length})
        </h2>
        {lessons.length === 0 ? (
          <p className="text-muted-foreground">
            Ce cours n&apos;a pas encore de fiches. Les explications restent visibles après chaque
            réponse dans les jeux.
          </p>
        ) : (
          <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {lessons.map((lesson, index) => (
              <li key={lesson.id} className="flex">
                <Link
                  href={`${home}/cours/${lesson.id}`}
                  // The lesson page is cached: prefetching it makes the click instant.
                  prefetch
                  className="flex w-full gap-4 rounded-md border border-border bg-card p-5 transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft font-display text-lg font-semibold text-primary-strong"
                  >
                    {index + 1}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-bold">{lesson.title}</span>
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
    </>
  );
}
