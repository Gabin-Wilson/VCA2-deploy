import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Page } from "@/components/layout/page";
import { CourseAdmin } from "@/app/admin/[token]/course-admin";
import { Card } from "@/components/ui/card";
import { requireAccount } from "@/lib/accounts/session";
import { ownedCoursePath, TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { LIBRARY_PATH } from "@/lib/config/library";
import { findOwnedCourse } from "@/lib/courses/admin";
import type { CourseRow } from "@/lib/supabase/types";

import { CoverField } from "./cover-field";
import { ListingForm } from "./listing-form";

export const metadata: Metadata = {
  title: "Gérer le cours",
  robots: { index: false, follow: false },
};

/**
 * Owner page of a course owned by the signed-in account. Same content as
 * the admin link page, plus the library settings, which need an owner.
 */
export default function OwnerCoursePage({ params }: PageProps<"/mes-cours/[courseId]">) {
  return (
    <Page width="wide">
      <Link
        href={TEACHER_HOME_PATH}
        className="self-start text-sm font-bold text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        ← Mes cours
      </Link>
      <Suspense fallback={<p className="text-muted-foreground">Chargement du cours…</p>}>
        <OwnerCourseContent params={params} />
      </Suspense>
    </Page>
  );
}

async function OwnerCourseContent({ params }: Pick<PageProps<"/mes-cours/[courseId]">, "params">) {
  const { courseId } = await params;
  const account = await requireAccount(ownedCoursePath(courseId));
  // Someone else's course answers 404 rather than 403: it does not confirm the id exists.
  const course = await findOwnedCourse(courseId, account.id);
  if (!course) notFound();

  return (
    <CourseAdmin
      course={course}
      access={{ kind: "owner", courseId: course.id }}
      librarySlot={<LibrarySection course={course} />}
    />
  );
}

/** Library settings of the course, and where it stands in the library. */
function LibrarySection({ course }: { course: CourseRow }) {
  const isPublic = course.visibility === "public";
  const published = course.status === "published";

  return (
    <section aria-labelledby="library-title" className="flex flex-col gap-4">
      <h2 id="library-title" className="font-display text-xl font-semibold">
        Bibliothèque
      </h2>
      {isPublic ? (
        <p className="text-muted-foreground">
          {published ? (
            <>
              Ce cours est visible dans la{" "}
              <Link href={LIBRARY_PATH} className="font-medium text-foreground underline">
                bibliothèque
              </Link>
              .
            </>
          ) : (
            "Ce cours apparaîtra dans la bibliothèque une fois publié."
          )}
        </p>
      ) : null}
      <Card>
        <CoverField
          access={{ kind: "owner", courseId: course.id }}
          title={course.title}
          subject={course.subject}
          level={course.level}
          coverPath={course.cover_path ?? null}
        />
      </Card>
      <Card>
        <ListingForm
          courseId={course.id}
          saved={{
            visibility: course.visibility,
            subject: course.subject ?? "",
            level: course.level ?? "",
            description: course.description,
            allowRemix: course.allow_remix,
          }}
        />
      </Card>
    </section>
  );
}
