import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LessonSheet } from "@/components/lessons/printable-sheet";
import { PrintToolbar } from "@/components/lessons/print-toolbar";
import { lessonIdSchema } from "@/lib/lessons/schemas";
import { listLessons } from "@/lib/lessons/service";
import { sheetFooter } from "@/lib/lessons/sheet-footer";
import { getPublishedCourseByShareCode } from "@/lib/play/service";

type Props = PageProps<"/c/[shareCode]/cours/[lessonId]/fiche">;

/** The browser names the PDF after the page title. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shareCode, lessonId } = await params;
  if (!lessonIdSchema.safeParse(lessonId).success) return { title: "Fiche" };
  const course = await getPublishedCourseByShareCode(shareCode);
  const lesson = course ? (await listLessons(course.id)).find((l) => l.id === lessonId) : null;
  return {
    title: lesson ? `Fiche - ${lesson.title}` : "Fiche",
    robots: { index: false, follow: false },
  };
}

/**
 * One lesson as a printable sheet: an A4 page, light whatever the site theme,
 * and a button to save it as PDF. No site header, so the page prints as is.
 */
export default function LessonSheetPage({ params }: Props) {
  return (
    <main className="print-sheets flex flex-1 flex-col gap-6 bg-muted px-4 py-6 sm:py-10">
      <Suspense fallback={<p className="text-center text-muted-foreground">Préparation…</p>}>
        <LessonSheetContent params={params} />
      </Suspense>
    </main>
  );
}

async function LessonSheetContent({ params }: Pick<Props, "params">) {
  const { shareCode, lessonId } = await params;
  // A malformed id would be a database error, not a missing page.
  if (!lessonIdSchema.safeParse(lessonId).success) notFound();
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();
  const [lessons, footer] = await Promise.all([
    listLessons(course.id),
    sheetFooter(course.share_code),
  ]);
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  if (index === -1) notFound();

  return (
    <>
      <PrintToolbar
        backHref={`/c/${course.share_code}/cours/${lessonId}`}
        backLabel="Retour à la notion"
      />
      <LessonSheet
        lesson={lessons[index]}
        courseTitle={course.title}
        number={index + 1}
        total={lessons.length}
        footer={footer}
      />
    </>
  );
}
