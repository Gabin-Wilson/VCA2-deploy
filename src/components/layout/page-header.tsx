import type { ReactNode } from "react";

// Client components import this file instead of page.tsx, which pulls the server-only site header.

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
