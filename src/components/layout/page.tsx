import type { HTMLAttributes, ReactNode } from "react";

import { SiteHeader } from "./site-header";

/** Width of a page's content. */
export type PageWidth = "narrow" | "reading" | "default" | "wide";

const WIDTHS: Record<PageWidth, string> = {
  // A form on its own (sign-in, course creation).
  narrow: "max-w-xl",
  // Long text (a lesson): about 70 characters a line.
  reading: "max-w-3xl",
  default: "max-w-6xl",
  // The projected leaderboard uses the whole screen.
  wide: "max-w-[96rem]",
};

/** Props of {@link Page}. */
export interface PageProps extends HTMLAttributes<HTMLElement> {
  width?: PageWidth;
  children: ReactNode;
}

/**
 * Frame of a standard page: the site header, then the main element with one
 * shared width and padding, so every screen lines up with the header. Full
 * screen views (a game, the review, the projected leaderboard) do not use it,
 * so they have no site header by construction.
 */
export function Page({ width = "default", className, children, ...props }: PageProps) {
  const base = `mx-auto flex w-full ${WIDTHS[width]} flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10`;
  return (
    <>
      {/* The header lines up with wide pages; narrower pages keep the standard header. */}
      <SiteHeader wide={width === "wide"} />
      <main className={className ? `${base} ${className}` : base} {...props}>
        {children}
      </main>
    </>
  );
}

export { PageHeader, type PageHeaderProps } from "./page-header";
