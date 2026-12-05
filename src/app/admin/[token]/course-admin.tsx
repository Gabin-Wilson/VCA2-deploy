import QRCode from "qrcode";
import Link from "next/link";
import type { ReactNode } from "react";

import { Badge, DIFFICULTY_LABELS } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { GenerationPanel } from "@/components/teacher/generation-panel";
import { Card } from "@/components/ui/card";
import { DIFFICULTY_LEVELS } from "@/lib/config/generation";
import { getPublicConfig } from "@/lib/config/public";
import type { AdminAccess } from "@/lib/courses/admin-access";
import { rowToQuestion } from "@/lib/courses/mappers";
import { countByFormat } from "@/lib/game/availability";
import { listQuestions } from "@/lib/courses/teacher";
import { listDocumentsForPanel } from "@/lib/generation/service";
import { listLessons } from "@/lib/lessons/service";
import type { LessonSummary } from "@/lib/lessons/types";
import type { Question } from "@/lib/game/types";
import type { CourseRow } from "@/lib/supabase/types";

import { AddQuestionForm } from "./add-question-form";
import { CopyField } from "./copy-field";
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
  /** Library settings, shown after the publication section (owner access only). */
  librarySlot?: ReactNode;
}

/**
 * Teacher space of one course: documents and AI generation, publication and
 * sharing, lesson and question review. Shared by the admin link page (`/admin/[token]`)
 * and the owner page (`/prof/cours/[courseId]`), which authorize the course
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
  const appUrl = getPublicConfig().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const published = course.status === "published";

  return (
    <>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{course.title}</h1>
          <Badge tone={published ? "success" : "neutral"}>
            {published ? "Publié" : "Brouillon"}
          </Badge>
          {course.visibility === "public" ? <Badge tone="warning">Bibliothèque</Badge> : null}
        </div>
      </header>

      {notice}

      <DocumentsSection
        documentsSlot={
          <GenerationPanel
            access={access}
            initialDocuments={await listDocumentsForPanel(course.id)}
            courseStatus={course.status}
          />
        }
      />

      <section aria-labelledby="publication-title" className="flex flex-col gap-4">
        <h2 id="publication-title" className="text-xl font-semibold">
          Publication
        </h2>
        <PublishControl access={access} status={course.status} questionCount={questions.length} />
        {published ? <SharePanel appUrl={appUrl} shareCode={course.share_code} /> : null}
      </section>

      <GamesSection
        access={access}
        formatCounts={countByFormat(questions)}
        disabledGames={course.disabled_games}
      />

      {librarySlot}

      <LessonsSection
        access={access}
        overview={course.overview}
        lessons={lessons}
        questionCounts={questionCounts}
      />

      <section aria-labelledby="questions-title" className="flex flex-col gap-6">
        <h2 id="questions-title" className="text-xl font-semibold">
          Questions ({questions.length})
        </h2>
        {questions.length === 0 ? (
          <p className="text-muted-foreground">
            Aucune question pour l&apos;instant. Génère-en depuis tes documents ou ajoute-en une à
            la main.
          </p>
        ) : (
          <QuestionsByDifficulty access={access} questions={questions} lessons={lessonSummaries} />
        )}
      </section>

      <section aria-labelledby="add-title" className="flex flex-col gap-3">
        <h2 id="add-title" className="text-xl font-semibold">
          Ajouter une question
        </h2>
        <Card>
          <AddQuestionForm access={access} lessons={lessonSummaries} />
        </Card>
      </section>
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
      {DIFFICULTY_LEVELS.map((level) => {
        const group = questions.filter((question) => question.difficulty === level);
        if (group.length === 0) return null;
        return (
          <div key={level} className="flex flex-col gap-3">
            <h3 className="text-lg font-medium">
              {DIFFICULTY_LABELS[level]} ({group.length})
            </h3>
            {group.map((question) => (
              <QuestionCard
                key={question.id}
                access={access}
                question={question}
                lessons={lessons}
              />
            ))}
          </div>
        );
      })}
    </>
  );
}

/** Student link, share code, QR code and leaderboard link of a published course. */
async function SharePanel({ appUrl, shareCode }: { appUrl: string; shareCode: string }) {
  const studentUrl = `${appUrl}/c/${shareCode}`;
  // Generated on the server so no QR code library reaches the browser. An
  // <img> with a data URI avoids injecting markup into the page.
  const svg = await QRCode.toString(studentUrl, { type: "svg", margin: 2 });
  const qrSrc = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-medium">Lien pour les élèves</h3>
        <CopyField id="student-link" label="Lien pour les élèves" value={studentUrl} />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          Ou le code à saisir sur la page d&apos;accueil
        </p>
        <p className="font-mono text-4xl font-bold tracking-widest">{shareCode}</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URI, nothing to optimise */}
      <img
        src={qrSrc}
        alt={`QR code du lien ${studentUrl}`}
        width={224}
        height={224}
        className="size-56 self-center rounded-lg border border-border"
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
