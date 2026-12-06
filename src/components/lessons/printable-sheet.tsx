import type { ReactNode } from "react";

import type { Lesson } from "@/lib/lessons/types";

/** Fill and text of each key point's number, cycling through the answer colours. */
const POINT_CHIPS = [
  "bg-answer-a-key text-on-answer-key",
  "bg-answer-b-key text-on-answer-key",
  "bg-answer-c-key text-on-answer-key",
  "bg-answer-d-key text-on-answer-key",
] as const;

/** The four squares of the Arcademy logo, as a small mark. */
function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 grid-cols-2 gap-0.5 ${className}`}>
      <span className="rounded-[2px] bg-answer-a" />
      <span className="rounded-[2px] bg-answer-b" />
      <span className="rounded-[2px] bg-answer-c" />
      <span className="rounded-[2px] bg-answer-d" />
    </span>
  );
}

/** Where to play the course, printed at the bottom of every sheet. */
export interface SheetFooterInfo {
  /** Full URL of the course, as printed. */
  playUrl: string;
  /** QR code of `playUrl` as a data URI (`qrCodeDataUri`). */
  qrCode: string;
}

/**
 * One A4 page of the printable course sheets. Always light, whatever the
 * site theme: the subtree forces the light tokens, and the page keeps its
 * colours when printed (see `.print-sheet` in globals.css).
 */
function SheetPage({ children, footer }: { children: ReactNode; footer: SheetFooterInfo }) {
  return (
    <article
      data-theme="light"
      className="print-sheet mx-auto flex w-full max-w-[210mm] flex-col gap-6 border border-border bg-card p-8 text-foreground sm:p-[14mm]"
    >
      {children}
      <footer className="mt-auto flex items-center gap-5 border-t-2 border-dashed border-border pt-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="font-display text-lg font-semibold">Entraîne-toi en jouant</p>
          <p className="text-sm text-muted-foreground">
            Scanne le code ou ouvre le lien pour réviser ce cours avec les mini-jeux.
          </p>
          <p className="break-all font-mono text-sm font-bold text-primary-strong">
            {footer.playUrl}
          </p>
        </div>
        {/* A data URI made on the server: next/image would add nothing here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={footer.qrCode}
          alt={`QR code vers ${footer.playUrl}`}
          className="size-20 shrink-0 rounded-sm border border-border"
        />
      </footer>
    </article>
  );
}

/** Small heading of a block of the sheet, with a coloured bar in front. */
function BlockTitle({ children, bar }: { children: ReactNode; bar: string }) {
  return (
    <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
      <span aria-hidden="true" className={`h-5 w-1.5 rounded-sm ${bar}`} />
      {children}
    </h2>
  );
}

/** Props of {@link LessonSheet}. */
export interface LessonSheetProps {
  lesson: Pick<Lesson, "title" | "summary" | "keyPoints" | "example" | "pitfall">;
  courseTitle: string;
  /** Rank of the lesson in the course, from 1, and the number of lessons. */
  number: number;
  total: number;
  footer: SheetFooterInfo;
}

/**
 * A lesson ("notion") laid out as a printable revision sheet: header band
 * with the course and the lesson title, the summary, the key points as
 * numbered cards, the example and the common pitfall side by side, and a QR
 * code to the games. Plain text only, like `LessonContent`.
 */
export function LessonSheet({ lesson, courseTitle, number, total, footer }: LessonSheetProps) {
  const extras = [lesson.example, lesson.pitfall].filter(Boolean).length;
  return (
    <SheetPage footer={footer}>
      <header className="flex flex-col gap-4 rounded-md bg-primary p-6 text-on-primary">
        <div className="flex items-center justify-between gap-4 text-sm font-bold">
          <span className="flex min-w-0 items-center gap-2">
            <LogoMark className="size-5" />
            <span className="truncate">{courseTitle}</span>
          </span>
          <span className="shrink-0 rounded-sm bg-card px-2.5 py-0.5 text-primary-strong">
            Fiche {number}/{total}
          </span>
        </div>
        <h1 className="font-display text-3xl font-semibold leading-tight text-balance sm:text-4xl">
          {lesson.title}
        </h1>
      </header>

      <section className="flex flex-col gap-2">
        <BlockTitle bar="bg-primary">L&apos;essentiel</BlockTitle>
        <p className="whitespace-pre-line text-lg leading-8">{lesson.summary}</p>
      </section>

      {lesson.keyPoints.length > 0 ? (
        <section className="flex flex-col gap-3">
          <BlockTitle bar="bg-secondary">À retenir</BlockTitle>
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {lesson.keyPoints.map((point, index) => (
              <li
                key={index}
                className="flex items-start gap-3 rounded-md border border-border bg-background p-3"
              >
                <span
                  aria-hidden="true"
                  className={`grid size-7 shrink-0 place-items-center rounded-full font-display text-sm font-bold ${POINT_CHIPS[index % POINT_CHIPS.length]}`}
                >
                  {index + 1}
                </span>
                <span className="leading-6">{point}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {extras > 0 ? (
        <div className={`grid grid-cols-1 gap-4 ${extras === 2 ? "sm:grid-cols-2" : ""}`}>
          {lesson.example ? (
            <section className="flex flex-col gap-2 rounded-md border-l-4 border-primary bg-primary-soft p-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-primary-strong">
                <SheetIcon paths={BULB_ICON} />
                Exemple
              </h2>
              <p className="whitespace-pre-line leading-7">{lesson.example}</p>
            </section>
          ) : null}
          {lesson.pitfall ? (
            <section className="flex flex-col gap-2 rounded-md border-l-4 border-warning bg-warning-soft p-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-warning">
                <SheetIcon paths={ALERT_ICON} />
                Piège fréquent
              </h2>
              <p className="whitespace-pre-line leading-7">{lesson.pitfall}</p>
            </section>
          ) : null}
        </div>
      ) : null}
    </SheetPage>
  );
}

/** Props of {@link CourseCoverSheet}. */
export interface CourseCoverSheetProps {
  courseTitle: string;
  overview: string;
  lessonTitles: string[];
  footer: SheetFooterInfo;
}

/**
 * First page of the full set of sheets: the course title, its overview and
 * the list of its lessons, like a table of contents.
 */
export function CourseCoverSheet({
  courseTitle,
  overview,
  lessonTitles,
  footer,
}: CourseCoverSheetProps) {
  return (
    <SheetPage footer={footer}>
      <header className="flex flex-col gap-4 rounded-md bg-primary p-6 text-on-primary">
        <span className="flex items-center gap-2 text-sm font-bold">
          <LogoMark className="size-5" />
          Fiches de révision
        </span>
        <h1 className="font-display text-4xl font-semibold leading-tight text-balance">
          {courseTitle}
        </h1>
        <p className="text-sm font-bold">
          {lessonTitles.length} notion{lessonTitles.length > 1 ? "s" : ""}
        </p>
      </header>

      {overview ? (
        <section className="flex flex-col gap-2">
          <BlockTitle bar="bg-primary">Le cours en bref</BlockTitle>
          <p className="whitespace-pre-line text-[0.95rem] leading-6">{overview}</p>
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <BlockTitle bar="bg-secondary">Sommaire</BlockTitle>
        <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {lessonTitles.map((title, index) => (
            <li
              key={index}
              className="flex items-center gap-3 rounded-md border border-border bg-background px-3 py-1.5 text-sm"
            >
              <span
                aria-hidden="true"
                className={`grid size-7 shrink-0 place-items-center rounded-full font-display text-sm font-bold ${POINT_CHIPS[index % POINT_CHIPS.length]}`}
              >
                {index + 1}
              </span>
              <span className="font-bold">{title}</span>
            </li>
          ))}
        </ol>
      </section>
    </SheetPage>
  );
}

const BULB_ICON = [
  "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",
  "M9 18h6",
  "M10 22h4",
];
const ALERT_ICON = [
  "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",
  "M12 9v4",
  "M12 17h.01",
];

function SheetIcon({ paths }: { paths: readonly string[] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
