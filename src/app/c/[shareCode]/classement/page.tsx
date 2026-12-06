import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LiveLeaderboard } from "@/components/leaderboard/live-leaderboard";
import { LogoMark } from "@/components/layout/site-header";
import { Card } from "@/components/ui/card";
import { getPublicConfig } from "@/lib/config/public";
import { qrCodeDataUri } from "@/lib/courses/qr";
import { getPublishedCourseByShareCode, listAvailableGameIds } from "@/lib/courses/public";
import { trimTrailingChars } from "@/lib/text";

/**
 * Projectable leaderboard of a published course: the global board large, one
 * board per game, and a join panel (QR code and share code) for the class.
 * Always dark and full screen. Params are awaited inside Suspense so the shell renders first.
 */
export default function LeaderboardPage({ params }: PageProps<"/c/[shareCode]/classement">) {
  return (
    // Projected on a classroom screen: always the dark theme, whatever the device prefers.
    <div data-theme="dark" className="flex min-h-dvh flex-1 flex-col bg-background text-foreground">
      <Suspense fallback={<p className="p-8 text-xl text-muted-foreground">Chargement…</p>}>
        <LeaderboardContent params={params} />
      </Suspense>
    </div>
  );
}

async function LeaderboardContent({
  params,
}: Pick<PageProps<"/c/[shareCode]/classement">, "params">) {
  const { shareCode } = await params;
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) notFound();

  const appUrl = trimTrailingChars(getPublicConfig().NEXT_PUBLIC_APP_URL, "/");
  const host = new URL(appUrl).host;
  const studentUrl = `${appUrl}/c/${course.share_code}`;
  const [qrSrc, gameIds] = await Promise.all([
    qrCodeDataUri(studentUrl),
    // One board per game the course offers: a hidden game has nobody to rank.
    listAvailableGameIds(course),
  ]);

  return (
    <main className="mx-auto grid w-full max-w-[96rem] flex-1 grid-cols-1 items-start gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8 lg:py-8 xl:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <header className="flex items-center gap-4">
          <LogoMark size={44} />
          <div className="min-w-0">
            <p className="text-lg font-bold text-muted-foreground">Classement en direct</p>
            <h1 className="truncate font-display text-4xl font-bold tracking-tight sm:text-5xl">
              {course.title}
            </h1>
          </div>
        </header>

        <Card className="lg:p-8">
          <LiveLeaderboard courseId={course.id} variant="projected" />
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          {gameIds.map((gameId) => (
            <Card key={gameId}>
              <LiveLeaderboard courseId={course.id} variant="projected" gameId={gameId} size={5} />
            </Card>
          ))}
        </div>
      </div>

      <aside className="flex flex-col items-center gap-5 rounded-md border border-border bg-card p-6 text-center lg:sticky lg:top-8 lg:p-8">
        <p className="font-display text-3xl font-semibold">Rejoins la partie</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URI, nothing to optimise */}
        <img
          src={qrSrc}
          alt={`QR code du lien ${studentUrl}`}
          width={288}
          height={288}
          // Dark modules on white whatever the theme, so every phone camera reads it.
          className="size-64 rounded-md bg-white p-2 xl:size-72"
        />
        <div className="flex flex-col gap-1">
          <p className="text-xl text-muted-foreground">ou va sur {host} et tape le code</p>
          <p className="font-mono text-5xl font-bold tracking-widest xl:text-6xl">
            {course.share_code}
          </p>
        </div>
      </aside>
    </main>
  );
}
