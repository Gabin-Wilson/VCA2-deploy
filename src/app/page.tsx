import Link from "next/link";

import { Page } from "@/components/layout/page";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SHARE_CODE_LENGTH } from "@/lib/config/access";
import { SIGN_IN_PATH } from "@/lib/config/accounts";
import { LIBRARY_PATH } from "@/lib/config/library";

import { joinCourse } from "./actions";

/**
 * Home page, kept bare on purpose: the slogan, the field to join a course with
 * its code, then the two other ways in (sign in, browse the library). It reads
 * no session, so it stays static; the site header already adapts to the
 * visitor.
 */
export default function Home() {
  return (
    <Page className="items-center justify-center gap-10 text-center lg:gap-14">
      <h1 className="max-w-4xl font-display text-5xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-7xl">
        Révise ton cours en jouant
      </h1>
      <form action={joinCourse} className="flex w-full max-w-xl flex-col gap-2">
        <label htmlFor="code" className="sr-only">
          Code du cours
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
            placeholder="Code du cours, ex. K7M2P9QX"
            aria-describedby="code-hint"
            className="min-h-14 text-center font-mono text-lg uppercase tracking-widest sm:flex-1"
          />
          <Button type="submit" size="lg">
            Rejoindre
          </Button>
        </div>
        <p id="code-hint" className="text-sm text-muted-foreground">
          Le code est donné avec le cours.
        </p>
      </form>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href={SIGN_IN_PATH} className={buttonClasses({ variant: "secondary", size: "lg" })}>
          Se connecter
        </Link>
        <Link href={LIBRARY_PATH} className={buttonClasses({ variant: "ghost", size: "lg" })}>
          Bibliothèque
        </Link>
      </div>
    </Page>
  );
}
