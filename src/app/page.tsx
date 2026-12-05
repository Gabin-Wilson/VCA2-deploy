import Link from "next/link";

import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { SHARE_CODE_LENGTH } from "@/lib/config/access";
import { TEACHER_HOME_PATH } from "@/lib/config/accounts";
import { LIBRARY_PATH } from "@/lib/config/library";

import { joinCourse } from "./actions";

/**
 * Home page: pitch of the product and its entry points: students join with a
 * code, anyone browses the library, teachers reach their courses.
 */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Révise ton cours en jouant
        </h1>
        <p className="text-lg leading-8 text-muted-foreground">
          Le professeur dépose ses documents, l&apos;IA en tire des questions classées par
          difficulté, et les élèves les révisent à travers des mini-jeux en se classant en direct.
        </p>
      </header>

      <Card className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Je suis élève</h2>
        <form action={joinCourse} className="flex flex-col gap-4">
          <Field
            label="Code du cours"
            htmlFor="code"
            hint="Ton professeur te donne ce code, ou un lien à ouvrir directement."
          >
            <Input
              id="code"
              name="code"
              required
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={SHARE_CODE_LENGTH}
              placeholder="Ex. K7M2P9QX"
              className="font-mono uppercase tracking-widest"
            />
          </Field>
          <Button type="submit" variant="secondary" size="lg" fullWidth>
            Rejoindre un cours
          </Button>
        </form>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Bibliothèque de cours</h2>
        <p className="text-muted-foreground">
          Des cours partagés par des professeurs, à jouer tout de suite ou à dupliquer pour sa
          classe.
        </p>
        <Link
          href={LIBRARY_PATH}
          className={buttonClasses({ variant: "secondary", size: "lg", fullWidth: true })}
        >
          Explorer la bibliothèque
        </Link>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Je suis professeur</h2>
        <p className="text-muted-foreground">
          Ton compte garde tous tes cours au même endroit. Les élèves, eux, jouent sans compte.
        </p>
        <Link href={TEACHER_HOME_PATH} className={buttonClasses({ size: "lg", fullWidth: true })}>
          Mes cours
        </Link>
        <Link
          href="/inscription"
          className={buttonClasses({ variant: "ghost", size: "lg", fullWidth: true })}
        >
          Créer un compte professeur
        </Link>
      </Card>
    </main>
  );
}
