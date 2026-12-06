"use client";

import { useOptimistic, useState, useTransition } from "react";

import { toggleFavoriteAction } from "@/app/actions";

/** Message shown when the favorite call fails before the server answers. */
const FAVORITE_ERROR_MESSAGE = "Impossible de mettre à jour les favoris. Réessaie.";

/** Props of {@link FavoriteButton}. */
export interface FavoriteButtonProps {
  /** Share code of the course (the favorite is identified by it). */
  shareCode: string;
  /** Title of the course, used in the accessible label. */
  courseTitle: string;
  /** Whether the course is a favorite when the page is rendered. */
  initialFavorite: boolean;
  className?: string;
}

/**
 * Star button that adds a course to the favorites of the signed-in account,
 * or removes it. The state flips at once and goes back with a message when
 * the server refuses. Only render it for a signed-in account.
 */
export function FavoriteButton({
  shareCode,
  courseTitle,
  initialFavorite,
  className = "",
}: FavoriteButtonProps) {
  const [favorite, setOptimisticFavorite] = useOptimistic(initialFavorite);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function toggle() {
    const next = !favorite;
    setError(null);
    startTransition(async () => {
      setOptimisticFavorite(next);
      try {
        const result = await toggleFavoriteAction(shareCode, next);
        if (!result.ok) setError(result.error);
      } catch {
        // Network failure: the transition ends, so the optimistic state reverts.
        setError(FAVORITE_ERROR_MESSAGE);
      }
    });
  }

  const label = favorite
    ? `Retirer « ${courseTitle} » des favoris`
    : `Ajouter « ${courseTitle} » aux favoris`;

  return (
    <span className={`inline-flex flex-col items-center ${className}`}>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={favorite}
        aria-label={label}
        title={label}
        className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:text-warning"
      >
        <svg
          viewBox="0 0 24 24"
          width="24"
          height="24"
          aria-hidden="true"
          fill={favorite ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        >
          <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" />
        </svg>
      </button>
      {error ? (
        <span role="alert" className="text-sm text-danger">
          {error}
        </span>
      ) : null}
    </span>
  );
}
