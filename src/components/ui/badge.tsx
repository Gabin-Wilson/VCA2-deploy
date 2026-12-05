import type { HTMLAttributes } from "react";

import type { Difficulty } from "@/lib/config/game";

/** Colour family of a badge, drawn from the theme tokens. */
export type BadgeTone = "neutral" | "success" | "warning" | "danger";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

/** Props of {@link Badge}. */
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

/** A small flat label. */
export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  const base = `inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 py-0.5 text-sm font-bold ${TONES[tone]}`;
  return <span className={className ? `${base} ${className}` : base} {...props} />;
}

/** French label of each difficulty level. */
export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  1: "Facile",
  2: "Moyen",
  3: "Difficile",
};

const DIFFICULTY_TONES: Record<Difficulty, BadgeTone> = {
  1: "success",
  2: "warning",
  3: "danger",
};

/** Badge showing a question difficulty: Facile, Moyen or Difficile. */
export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <Badge tone={DIFFICULTY_TONES[difficulty]}>
      {/* One to three filled dots, so the level reads without the colour. */}
      <span className="inline-flex gap-0.5" aria-hidden="true">
        {([1, 2, 3] as const).map((level) => (
          <span
            key={level}
            className={`size-1.5 rounded-full bg-current ${level <= difficulty ? "" : "opacity-30"}`}
          />
        ))}
      </span>
      {DIFFICULTY_LABELS[difficulty]}
    </Badge>
  );
}
