import Link from "next/link";
import { Suspense } from "react";

import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/**
 * Header of every standard page (rendered by `Page`): logo back to the home
 * page, the two places anyone can go from anywhere, and the theme switch.
 */
export function SiteHeader({ wide = false }: { wide?: boolean }) {
  return (
    <header className="border-b border-border bg-card">
      <div
        className={`mx-auto flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 ${wide ? "max-w-[96rem]" : "max-w-6xl"}`}
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <LogoMark />
          <span className="font-display text-xl font-bold tracking-tight">VCA2</span>
        </Link>
        <nav aria-label="Navigation principale" className="flex items-center gap-1 sm:gap-2">
          {/* The current-page highlight needs the URL, which streams in after prerendering. */}
          <Suspense fallback={<NavLinks />}>
            <NavLinks highlightCurrent />
          </Suspense>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

/** The four answer colours as a 2×2 block: the product's mark. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
      <rect x="0" y="0" width="13" height="13" rx="2" className="fill-answer-a-key" />
      <rect x="15" y="0" width="13" height="13" rx="2" className="fill-answer-b-key" />
      <rect x="0" y="15" width="13" height="13" rx="2" className="fill-answer-c-key" />
      <rect x="15" y="15" width="13" height="13" rx="2" className="fill-answer-d-key" />
    </svg>
  );
}
