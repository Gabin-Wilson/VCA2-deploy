import { notFound } from "next/navigation";
import { Suspense } from "react";

import { FavoriteButton } from "@/components/favorites/favorite-button";
import { Page } from "@/components/layout/page";
import { PAGE_PADDING } from "@/components/layout/spacing";
import { CourseHome } from "@/components/play/course-home";
import { getCurrentAccount } from "@/lib/accounts/session";
import {
  getPublishedCourseByShareCode,
  listAvailableGameIds,
  listCourseLessons,
  type PublishedCourse,
} from "@/lib/courses/public";
import { isFavoriteCourse } from "@/lib/favorites/service";

/**
 * Student entry of a course, reached through its public share link. Params are
 * awaited inside Suspense so the shell can render before the code is known.
 * The course content comes from the server cache, so a `<Link prefetch>`
 * carries it; the favorite star, which reads the session, streams on its own.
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

  const [lessons, gameIds] = await Promise.all([
    listCourseLessons(course.id),
    listAvailableGameIds(course),
  ]);

  return (
    <CourseHome
      shareCode={course.share_code}
      courseId={course.id}
      title={course.title}
      lessonCount={lessons.length}
      availableGameIds={gameIds}
      headerActions={
        // Uncached and per session: kept out of the way of the cached content.
        <Suspense fallback={null}>
          <CourseFavorite course={course} />
        </Suspense>
      }
    />
  );
}

/** The favorite star, only for a signed-in account. */
async function CourseFavorite({ course }: { course: PublishedCourse }) {
  const account = await getCurrentAccount();
  if (!account) return null;
  const initialFavorite = await isFavoriteCourse(account.id, course.id);
  return (
    <FavoriteButton
      shareCode={course.share_code}
      courseTitle={course.title}
      initialFavorite={initialFavorite}
    />
  );
}
