import type { HTMLAttributes, ReactNode } from "react";

import { SiteHeader } from "./site-header";
import { PAGE_PADDING } from "./spacing";

/** Width of a page's content. */
export type PageWidth = "narrow" | "reading" | "default" | "wide" | "full";

const WIDTHS: Record<PageWidth, string> = {
  // A form on its own (sign-in, course creation).
  narrow: "max-w-xl",
  // Long text (a lesson): about 70 characters a line.
  reading: "max-w-3xl",
  default: "max-w-6xl",
  // The projected leaderboard uses the whole screen.
  wide: "max-w-[96rem]",
  // Edge to edge: children set their own margins (a flush side panel).
  full: "",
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
  const base =
    width === "full"
      ? "flex w-full flex-1 flex-col"
      : `mx-auto flex w-full ${WIDTHS[width]} flex-1 flex-col gap-8 ${PAGE_PADDING}`;
  return (
    <>
      {/* The header lines up with the page width; "full" pages get an unbounded header. */}
      <SiteHeader width={width === "full" ? "full" : width === "wide" ? "wide" : "default"} />
      <main className={className ? `${base} ${className}` : base} {...props}>
        {children}
      </main>
    </>
  );
}

export { PageHeader, type PageHeaderProps } from "./page-header";
