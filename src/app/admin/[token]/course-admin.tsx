import Link from "next/link";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { GenerationPanel } from "@/components/teacher/generation-panel";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { DIFFICULTY_BANDS } from "@/lib/config/game";
import { getPublicConfig } from "@/lib/config/public";
import type { AdminAccess } from "@/lib/courses/admin-access";
import { rowToQuestion } from "@/lib/courses/mappers";
import { qrCodeDataUri } from "@/lib/courses/qr";
import { listQuestions } from "@/lib/courses/teacher";
import { listDocumentsForPanel } from "@/lib/generation/service";
import { listLessons } from "@/lib/lessons/service";
import type { LessonSummary } from "@/lib/lessons/types";
import { countByFormat } from "@/lib/game/availability";
import { parseGameSpeed } from "@/lib/game/timing";
import type { Question } from "@/lib/game/types";
import type { CourseRow } from "@/lib/supabase/types";
import { trimTrailingChars } from "@/lib/text";

import { AddQuestionForm } from "./add-question-form";
import { CopyField } from "./copy-field";
import { DeleteCourseSection } from "./delete-course-section";
import { DocumentsSection } from "./documents-section";
import { GamesSection } from "./games-section";
import { LessonsSection } from "./lessons-section";
import { PublishControl } from "./publish-control";
import { QuestionCard } from "./question-card";

/** Props of {@link CourseAdmin}. */
export interface CourseAdminProps {
  /** The course, already authorized by the page. */
  course: CourseRow;
  /** How the teacher reached it; sent back with every action. */
  access: AdminAccess;
  /** Shown right under the title: admin link warning, or account navigation. */
  notice?: ReactNode;
  /** Library settings, shown in their own tab (owner access only). */
  librarySlot?: ReactNode;
}

/**
 * Teacher space of one course: documents and AI generation, publication and
 * sharing, lesson and question review. Shared by the admin link page (`/admin/[token]`)
 * and the owner page (`/mes-cours/[courseId]`), which authorize the course
 * before rendering it.
 */
export async function CourseAdmin({ course, access, notice, librarySlot }: CourseAdminProps) {
  const [questionRows, lessons] = await Promise.all([
    listQuestions(course.id),
    listLessons(course.id),
  ]);
  const questions = questionRows.map(rowToQuestion);
  const lessonSummaries: LessonSummary[] = lessons.map(({ id, title }) => ({ id, title }));
  const questionCounts: Record<string, number> = {};
  for (const question of questions) {
    if (question.lessonId) {
      questionCounts[question.lessonId] = (questionCounts[question.lessonId] ?? 0) + 1;
    }
  }
  const appUrl = trimTrailingChars(getPublicConfig().NEXT_PUBLIC_APP_URL, "/");
  const published = course.status === "published";

  return (
    <>
      <PageHeader
        eyebrow="Mon cours"
        title={course.title}
        badges={
          <>
            <Badge tone={published ? "success" : "neutral"}>
              {published ? "Publié" : "Brouillon"}
            </Badge>
            {course.visibility === "public" ? <Badge tone="warning">Bibliothèque</Badge> : null}
          </>
        }
      />

      {notice}

      {/* Wide screens: the work in tabs on the left, publication and sharing always in view on the right. */}
      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          <Tabs
            label="Sections du cours"
            // Once there are questions, reviewing them is the usual next step.
            defaultId={questions.length > 0 ? "questions" : "documents"}
            items={[
              {
                id: "documents",
                label: "Documents et IA",
                content: (
                  <DocumentsSection
                    documentsSlot={
                      <GenerationPanel
                        access={access}
                        initialDocuments={await listDocumentsForPanel(course.id)}
                        courseStatus={course.status}
                        defaultTopic={[course.title, course.subject, course.level]
                          .filter(Boolean)
                          .join(", ")}
                        questionsTabId="questions"
                        lessonsTabId="notions"
                      />
                    }
                  />
                ),
              },
              ...(librarySlot
                ? [{ id: "bibliotheque", label: "Bibliothèque", content: librarySlot }]
                : []),
              {
                id: "questions",
                label: <TabLabel text="Questions" count={questions.length} />,
                content: (
                  <section aria-labelledby="questions-title" className="flex flex-col gap-6">
                    <h2 id="questions-title" className="sr-only">
                      Questions
                    </h2>
                    <details className="group rounded-md border border-border bg-card">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-bold text-primary-strong focus-visible:outline-2 focus-visible:outline-primary sm:px-6 [&::-webkit-details-marker]:hidden">
                        <span aria-hidden="true" className="text-xl leading-none group-open:hidden">
                          +
                        </span>
                        <span
                          aria-hidden="true"
                          className="hidden text-xl leading-none group-open:inline"
                        >
                          −
                        </span>
                        Ajouter une question à la main
                      </summary>
                      <div className="border-t border-border p-4 sm:p-6">
                        <AddQuestionForm access={access} lessons={lessonSummaries} />
                      </div>
                    </details>
                    {questions.length === 0 ? (
                      <p className="text-muted-foreground">
                        Aucune question pour l&apos;instant. Génère-en depuis l&apos;onglet «
                        Documents et IA » ou ajoute-en une à la main.
                      </p>
                    ) : (
                      <QuestionsByDifficulty
                        access={access}
                        questions={questions}
                        lessons={lessonSummaries}
                      />
                    )}
                  </section>
                ),
              },
              {
                id: "notions",
                label: <TabLabel text="Notions" count={lessons.length} />,
                content: (
                  <LessonsSection
                    access={access}
                    overview={course.overview}
                    lessons={lessons}
                    questionCounts={questionCounts}
                  />
                ),
              },
            ]}
          />
        </div>

        <aside className="flex flex-col gap-8">
          <section aria-labelledby="publication-title" className="flex flex-col gap-4">
            <h2 id="publication-title" className="font-display text-xl font-semibold">
              Publication
            </h2>
            <PublishControl
              access={access}
              status={course.status}
              visibility={course.visibility}
              questionCount={questions.length}
              canBePublic={course.owner_id !== null}
            />
            {published ? <SharePanel appUrl={appUrl} shareCode={course.share_code} /> : null}
          </section>

          <GamesSection
            access={access}
            formatCounts={countByFormat(questions)}
            disabledGames={course.disabled_games}
            gameSpeed={parseGameSpeed(course.game_speed)}
          />

          <DeleteCourseSection access={access} title={course.title} />
        </aside>
      </div>
    </>
  );
}

/** Tab label with its item count in a small pill. */
function TabLabel({ text, count }: { text: string; count: number }) {
  return (
    <>
      {text}
      <span className="rounded-sm bg-muted px-1.5 text-sm font-bold text-muted-foreground tabular-nums">
        {count}
      </span>
    </>
  );
}

function QuestionsByDifficulty({
  access,
  questions,
  lessons,
}: {
  access: AdminAccess;
  questions: Question[];
  lessons: LessonSummary[];
}) {
  return (
    <>
      {DIFFICULTY_BANDS.map((band) => {
        const group = questions
          .filter((question) => question.difficulty >= band.min && question.difficulty <= band.max)
          .sort((a, b) => a.difficulty - b.difficulty);
        if (group.length === 0) return null;
        return (
          <div key={band.key} className="flex flex-col gap-3">
            <h3 className="font-display text-lg font-semibold">
              {band.label} ({group.length})
            </h3>
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              {group.map((question) => (
                <QuestionCard
                  key={question.id}
                  access={access}
                  question={question}
                  lessons={lessons}
                />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Student link, share code, QR code and leaderboard link of a published course. */
async function SharePanel({ appUrl, shareCode }: { appUrl: string; shareCode: string }) {
  const studentUrl = `${appUrl}/c/${shareCode}`;
  const qrSrc = await qrCodeDataUri(studentUrl);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h3 className="font-bold">Lien pour les élèves</h3>
        <CopyField id="student-link" label="Lien pour les élèves" value={studentUrl} />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          Ou le code à saisir sur la page d&apos;accueil
        </p>
        <p className="font-mono text-3xl font-bold tracking-widest">{shareCode}</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URI, nothing to optimise */}
      <img
        src={qrSrc}
        alt={`QR code du lien ${studentUrl}`}
        width={192}
        height={192}
        // Dark modules on white whatever the theme, so every phone camera reads it.
        className="size-48 self-center rounded-md border border-border bg-white p-1"
      />
      <Link
        href={`/c/${shareCode}/classement`}
        className={buttonClasses({ variant: "secondary", size: "lg" })}
      >
        Ouvrir le classement projetable
      </Link>
    </Card>
  );
}
