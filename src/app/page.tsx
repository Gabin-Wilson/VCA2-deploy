import Link from "next/link";

import { Page } from "@/components/layout/page";
import { AnswerContent, answerClasses, type AnswerState } from "@/components/ui/answer";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SHARE_CODE_LENGTH } from "@/lib/config/access";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { LIBRARY_PATH } from "@/lib/config/library";

import { joinCourse } from "./actions";

const STEPS = [
  {
    title: "Le prof dépose son cours",
    text: "PDF, Word, PowerPoint, images ou texte collé.",
    chip: "bg-answer-a-key text-on-answer-key",
  },
  {
    title: "L'IA prépare les questions",
    text: "Des QCM classés du plus facile au plus difficile, que le prof relit.",
    chip: "bg-answer-b-key text-on-answer-key",
  },
  {
    title: "Les élèves jouent",
    text: "Trois mini-jeux et un classement en direct, sans créer de compte.",
    chip: "bg-answer-d-key text-on-answer-key",
  },
] as const;

/**
 * Home page: the student joins with a code right away; the pitch, a preview of
 * a game and the three steps explain the product; the library and the teacher
 * space are the two other ways in.
 */
export default function Home() {
  return (
    <Page className="gap-14 lg:gap-20">
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-16">
        <div className="flex flex-col gap-6">
          <p className="text-sm font-bold text-secondary">Révision par mini-jeux</p>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Révise ton cours en jouant
          </h1>
          <p className="max-w-xl text-lg leading-8 text-muted-foreground sm:text-xl">
            Le professeur dépose ses documents, l&apos;IA en tire des questions classées par
            difficulté, et la classe les révise à travers des mini-jeux en se classant en direct.
          </p>
          <form action={joinCourse} className="flex max-w-lg flex-col gap-2">
            <label htmlFor="code" className="font-bold">
              Tu as un code de cours ?
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                id="code"
                name="code"
                required
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={SHARE_CODE_LENGTH}
                placeholder="Ex. K7M2P9QX"
                aria-describedby="code-hint"
                className="min-h-14 font-mono text-lg uppercase tracking-widest sm:flex-1"
              />
              <Button type="submit" size="lg">
                Rejoindre
              </Button>
            </div>
            <p id="code-hint" className="text-sm text-muted-foreground">
              Ton professeur te donne ce code, ou un lien à ouvrir directement.
            </p>
          </form>
        </div>
        <GamePreview />
      </section>

      <section aria-labelledby="steps-title" className="flex flex-col gap-6">
        <h2 id="steps-title" className="font-display text-2xl font-semibold">
          Comment ça marche
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-4 rounded-md border border-border bg-card p-5">
              <span
                aria-hidden="true"
                className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-lg font-bold ${step.chip}`}
              >
                {i + 1}
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-bold">{step.title}</h3>
                <p className="text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-2xl font-semibold">Bibliothèque de cours</h2>
          <p className="flex-1 text-muted-foreground">
            Des cours partagés par des professeurs, à jouer tout de suite ou à dupliquer pour sa
            classe.
          </p>
          <Link
            href={LIBRARY_PATH}
            className={`${buttonClasses({ variant: "secondary", size: "lg" })} self-start`}
          >
            Explorer la bibliothèque
          </Link>
        </Card>
        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-2xl font-semibold">Je suis professeur</h2>
          <p className="flex-1 text-muted-foreground">
            Ton compte garde tous tes cours au même endroit. Les élèves, eux, jouent sans compte.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={TEACHER_HOME_PATH} className={buttonClasses({ size: "lg" })}>
              Mes cours
            </Link>
            <Link href="/inscription" className={buttonClasses({ variant: "ghost", size: "lg" })}>
              Créer un compte
            </Link>
          </div>
        </Card>
      </section>
    </Page>
  );
}

const PREVIEW_ANSWERS: { text: string; state: AnswerState }[] = [
  { text: "La mitochondrie", state: "dimmed" },
  { text: "Le chloroplaste", state: "correct" },
  { text: "Le noyau", state: "dimmed" },
  { text: "Le ribosome", state: "dimmed" },
];

/** Still picture of a question just answered, to show what the students play. */
function GamePreview() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex select-none flex-col gap-4 rounded-md border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex items-center justify-between text-sm font-bold">
        <span>Quiz chrono · 3/10</span>
        <span className="font-display text-lg text-primary">2 450 pts</span>
      </div>
      <div className="h-2.5 bg-primary-soft">
        <div className="h-full w-3/5 bg-primary" />
      </div>
      <p className="text-lg font-bold">Quel organite assure la photosynthèse ?</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {PREVIEW_ANSWERS.map((answer, i) => (
          <div
            key={answer.text}
            className={`flex min-h-14 items-center gap-3 rounded-md border-2 px-3 py-2 font-bold ${answerClasses(i, answer.state)}`}
          >
            <AnswerContent index={i} state={answer.state}>
              {answer.text}
            </AnswerContent>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 rounded-md bg-success-soft px-4 py-2.5 font-bold text-success">
        Bonne réponse !<span className="ml-auto font-display text-lg">+850</span>
      </div>
    </div>
  );
}
