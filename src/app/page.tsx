import Link from "next/link";

import { Page } from "@/components/layout/page";
import { AnswerContent, answerClasses, type AnswerState } from "@/components/ui/answer";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SHARE_CODE_LENGTH } from "@/lib/config/access";
import { NEW_COURSE_PATH, TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { GAME_IDS } from "@/lib/config/game";
import { LIBRARY_PATH } from "@/lib/config/library";

import { joinCourse } from "./actions";

const STEPS = [
  {
    title: "Le prof donne son cours",
    text: "Un simple thème suffit, ou ses documents : PDF, Word, PowerPoint, images.",
    chip: "bg-answer-a-key text-on-answer-key",
  },
  {
    title: "L'IA prépare les questions",
    text: "Des QCM classés du plus facile au plus difficile, que le prof relit.",
    chip: "bg-answer-b-key text-on-answer-key",
  },
  {
    title: "Les élèves jouent",
    text: `${GAME_IDS.length} mini-jeux et un classement en direct, sans créer de compte.`,
    chip: "bg-answer-d-key text-on-answer-key",
  },
] as const;

/**
 * Home page: the student joins with a code right away; right under it, a
 * visitor without a code finds the two other ways in (the library, and course
 * creation for a teacher). The pitch, a preview of a game and the three steps
 * explain the product; the cards at the bottom repeat the ways in.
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
          <section aria-labelledby="no-code-title" className="flex max-w-xl flex-col gap-3">
            <h2 id="no-code-title" className="font-bold">
              Pas de code ?
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <EntryLink
                href={LIBRARY_PATH}
                title="Jouer un cours partagé"
                text="Bibliothèque de cours"
                tile="bg-secondary text-on-secondary"
                paths={BOOK_ICON}
              />
              <EntryLink
                href={NEW_COURSE_PATH}
                title="Je suis professeur"
                text="Créer un cours"
                tile="bg-primary text-on-primary"
                paths={PLUS_ICON}
              />
            </div>
          </section>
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

const BOOK_ICON = [
  "M12 7v14",
  "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
];
const PLUS_ICON = ["M12 5v14", "M5 12h14"];

/**
 * A way in for a visitor without a course code: icon tile, title, one line and
 * a chevron, the whole card being the link.
 */
function EntryLink({
  href,
  title,
  text,
  tile,
  paths,
}: {
  href: string;
  title: string;
  text: string;
  tile: string;
  paths: readonly string[];
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-md border-2 border-border bg-card p-3 transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span
        aria-hidden="true"
        className={`grid size-11 shrink-0 place-items-center rounded-md ${tile}`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-6"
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
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-bold leading-6">{title}</span>
        <span className="text-sm text-muted-foreground">{text}</span>
      </span>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-5 shrink-0 text-primary transition-transform duration-150 group-hover:translate-x-0.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m9 18 6-6-6-6" />
      </svg>
    </Link>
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
