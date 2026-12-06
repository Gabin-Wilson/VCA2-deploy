import { notFound } from "next/navigation";
import { Suspense } from "react";

import { FavoriteButton } from "@/components/favorites/favorite-button";
import { Page } from "@/components/layout/page";
import { PAGE_PADDING } from "@/components/layout/spacing";
import { CourseHome } from "@/components/play/course-home";
import { getCurrentAccount } from "@/lib/accounts/session";
import { isFavoriteCourse } from "@/lib/favorites/service";
import { listLessons } from "@/lib/lessons/service";
import { getPublishedCourseByShareCode, listAvailableGameIds } from "@/lib/play/service";

/**
 * Student entry of a course, reached through its public share link. Params are
 * awaited inside Suspense so the shell can render before the code is known.
 */
export default function CoursePage({ params }: PageProps<"/c/[shareCode]">) {
  return (
    <Page width="full">
      <Suspense
        fallback={<p className={`${PAGE_PADDING} text-muted-foreground`}>Chargement du cours…</p>}
      >
        <CourseContent params={params} />
      </Suspense>
    </Page>
  );
}

async function CourseContent({ params }: Pick<PageProps<"/c/[shareCode]">, "params">) {
  const { shareCode } = await params;
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();

  const [lessons, gameIds, favorite] = await Promise.all([
    listLessons(course.id),
    listAvailableGameIds(course),
    // The favorite star only exists for a signed-in account.
    getCurrentAccount().then(async (account) =>
      account ? { initial: await isFavoriteCourse(account.id, course.id) } : null,
    ),
  ]);

  return (
    <CourseHome
      shareCode={course.share_code}
      courseId={course.id}
      title={course.title}
      lessonCount={lessons.length}
      availableGameIds={gameIds}
      headerActions={
        favorite ? (
          <FavoriteButton
            shareCode={course.share_code}
            courseTitle={course.title}
            initialFavorite={favorite.initial}
          />
        ) : null
      }
    />
  );
}
