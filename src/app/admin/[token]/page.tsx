import QRCode from "qrcode";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Badge, DIFFICULTY_LABELS } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { GenerationPanel } from "@/components/teacher/generation-panel";
import { Card } from "@/components/ui/card";
import { DIFFICULTY_LEVELS } from "@/lib/config/generation";
import { getPublicConfig } from "@/lib/config/public";
import { findCourseByAdminToken } from "@/lib/courses/admin";
import { rowToQuestion } from "@/lib/courses/mappers";
import { listQuestions } from "@/lib/courses/teacher";
import { listDocumentsForPanel } from "@/lib/generation/service";
import type { Question } from "@/lib/game/types";

import { AddQuestionForm } from "./add-question-form";
import { CopyField } from "./copy-field";
import { DocumentsSection } from "./documents-section";
import { PublishControl } from "./publish-control";
import { QuestionCard } from "./question-card";

/**
 * Teacher space of one course, reached through its secret admin link. Params
 * are awaited inside Suspense so the shell can render before the token is known.
 */
export default function AdminPage({ params }: PageProps<"/admin/[token]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-muted-foreground">Chargement du cours…</p>}>
        <AdminContent params={params} />
      </Suspense>
    </main>
  );
}

async function AdminContent({ params }: Pick<PageProps<"/admin/[token]">, "params">) {
  const { token } = await params;
  const course = await findCourseByAdminToken(token);
  if (!course) notFound();

  const questions = (await listQuestions(course.id)).map(rowToQuestion);
  const appUrl = getPublicConfig().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const adminUrl = `${appUrl}/admin/${token}`;
  const published = course.status === "published";

  return (
    <>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{course.title}</h1>
          <Badge tone={published ? "success" : "neutral"}>
            {published ? "Publié" : "Brouillon"}
          </Badge>
        </div>
      </header>

      <section
        aria-labelledby="admin-link-title"
        className="flex flex-col gap-3 rounded-xl border-2 border-warning bg-warning/10 p-4 sm:p-6"
      >
        <h2 id="admin-link-title" className="text-lg font-semibold text-warning">
          Garde ce lien secret : il donne le contrôle du cours
        </h2>
        <p>
          Il n&apos;y a pas de compte : toute personne qui possède ce lien peut modifier ou publier
          le cours. Enregistre-le en favori ou envoie-le-toi, tu ne pourras pas le retrouver
          ailleurs.
        </p>
        <CopyField id="admin-link" label="Lien d'administration" value={adminUrl} />
      </section>

      <DocumentsSection
        documentsSlot={
          <GenerationPanel
            adminToken={token}
            initialDocuments={await listDocumentsForPanel(course.id)}
            courseStatus={course.status}
          />
        }
      />

      <section aria-labelledby="publication-title" className="flex flex-col gap-4">
        <h2 id="publication-title" className="text-xl font-semibold">
          Publication
        </h2>
        <PublishControl token={token} status={course.status} questionCount={questions.length} />
        {published ? <SharePanel appUrl={appUrl} shareCode={course.share_code} /> : null}
      </section>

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
          <QuestionsByDifficulty token={token} questions={questions} />
        )}
      </section>

      <section aria-labelledby="add-title" className="flex flex-col gap-3">
        <h2 id="add-title" className="text-xl font-semibold">
          Ajouter une question
        </h2>
        <Card>
          <AddQuestionForm token={token} />
        </Card>
      </section>
    </>
  );
}

function QuestionsByDifficulty({ token, questions }: { token: string; questions: Question[] }) {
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
              <QuestionCard key={question.id} token={token} question={question} />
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
