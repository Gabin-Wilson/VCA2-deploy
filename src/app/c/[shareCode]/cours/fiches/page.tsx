import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CourseCoverSheet, LessonSheet } from "@/components/lessons/printable-sheet";
import { PrintToolbar } from "@/components/lessons/print-toolbar";
import { getCourseOverview, listLessons } from "@/lib/lessons/service";
import { sheetFooter } from "@/lib/lessons/sheet-footer";
import { getPublishedCourseByShareCode } from "@/lib/play/service";

type Props = PageProps<"/c/[shareCode]/cours/fiches">;

/** The browser names the PDF after the page title. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shareCode } = await params;
  const course = await getPublishedCourseByShareCode(shareCode);
  return {
    title: course ? `Fiches - ${course.title}` : "Fiches",
    robots: { index: false, follow: false },
  };
}

/**
 * Every lesson of a course as printable sheets, after a cover page with the
 * overview and the table of contents: one A4 page each, saved as one PDF.
 */
export default function CourseSheetsPage({ params }: Props) {
  return (
    <main className="print-sheets flex flex-1 flex-col gap-6 bg-muted px-4 py-6 sm:py-10">
      <Suspense fallback={<p className="text-center text-muted-foreground">Préparation…</p>}>
        <CourseSheetsContent params={params} />
      </Suspense>
    </main>
  );
}

async function CourseSheetsContent({ params }: Pick<Props, "params">) {
  const { shareCode } = await params;
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();
  const [lessons, overview, footer] = await Promise.all([
    listLessons(course.id),
    getCourseOverview(course.id),
    sheetFooter(course.share_code),
  ]);
  if (lessons.length === 0) notFound();

  return (
    <>
      <PrintToolbar backHref={`/c/${course.share_code}/cours`} backLabel="Retour au cours" />
      <CourseCoverSheet
        courseTitle={course.title}
        overview={overview}
        lessonTitles={lessons.map((lesson) => lesson.title)}
        footer={footer}
      />
      {lessons.map((lesson, index) => (
        <LessonSheet
          key={lesson.id}
          lesson={lesson}
          courseTitle={course.title}
          number={index + 1}
          total={lessons.length}
          footer={footer}
        />
      ))}
    </>
  );
}
