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

/** Props of {@link PageHeader}. */
export interface PageHeaderProps {
  title: ReactNode;
  /** Small line above the title, such as the section name. */
  eyebrow?: ReactNode;
  /** One or two sentences under the title. */
  description?: ReactNode;
  /** Actions, aligned to the right on wide screens. */
  actions?: ReactNode;
  /** Badges next to the title. */
  badges?: ReactNode;
}

/** Title block of a page: eyebrow, title with badges, description and actions. */
export function PageHeader({ title, eyebrow, description, actions, badges }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        {eyebrow ? <p className="text-sm font-bold text-muted-foreground">{eyebrow}</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>
          {badges}
        </div>
        {description ? (
          <p className="max-w-3xl text-lg leading-7 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-3">{actions}</div> : null}
    </header>
  );
}
