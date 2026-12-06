import Link from "next/link";
import { Suspense } from "react";

import { NavLinks } from "./nav-links";
import { AccountMenu } from "./account-menu";

const HEADER_WIDTHS = {
  default: "max-w-6xl",
  wide: "max-w-[96rem]",
  // Edge to edge, like a full-width page.
  full: "",
} as const;

/**
 * Header of every standard page (rendered by `Page`): logo back to the home
 * page, the library, and the account menu (which also holds the theme choice).
 * `width` follows the page below it; `full` has no maximum width.
 */
export function SiteHeader({ width = "default" }: { width?: "default" | "wide" | "full" }) {
  return (
    <header className="border-b border-border bg-card">
      <div
        className={`mx-auto flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 ${HEADER_WIDTHS[width]}`}
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <LogoMark />
          <span className="font-display text-xl font-bold tracking-tight">Arcademy</span>
        </Link>
        <nav aria-label="Navigation principale" className="flex items-center gap-1 sm:gap-2">
          {/* The current-page highlight needs the URL, which streams in after prerendering. */}
          <Suspense fallback={<NavLinks />}>
            <NavLinks highlightCurrent />
          </Suspense>
          {/* Same-size placeholder: no layout shift, and no signed-out flash while the session streams in. */}
          <Suspense
            fallback={
              <span
                aria-hidden="true"
                className="size-11 shrink-0 rounded-full border border-border bg-muted"
              />
            }
          >
            <AccountMenu />
          </Suspense>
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
