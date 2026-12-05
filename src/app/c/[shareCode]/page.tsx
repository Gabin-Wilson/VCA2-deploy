import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CourseHome } from "@/components/play/course-home";
import { listLessons } from "@/lib/lessons/service";
import { getPublishedCourseByShareCode, listAvailableGameIds } from "@/lib/play/service";

/**
 * Student entry of a course, reached through its public share link. Params are
 * awaited inside Suspense so the shell can render before the code is known.
 */
export default function CoursePage({ params }: PageProps<"/c/[shareCode]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-muted-foreground">Chargement du cours…</p>}>
        <CourseContent params={params} />
      </Suspense>
    </main>
  );
}

async function CourseContent({ params }: Pick<PageProps<"/c/[shareCode]">, "params">) {
  const { shareCode } = await params;
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();

  const [lessons, gameIds] = await Promise.all([
    listLessons(course.id),
    listAvailableGameIds(course),
  ]);

  return (
    <CourseHome
      shareCode={course.share_code}
      courseId={course.id}
      title={course.title}
      lessonCount={lessons.length}
      availableGameIds={gameIds}
    />
  );
}
