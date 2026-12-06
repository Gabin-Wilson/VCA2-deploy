import type { HTMLAttributes } from "react";

import type { Difficulty } from "@/lib/config/game";
import { difficultyBand } from "@/lib/game/difficulties";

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

/** Short label of a difficulty level, such as "Niv. 7". */
export function difficultyLabel(level: Difficulty): string {
  return `Niv. ${level}`;
}

/** Badge showing a question difficulty ("Niv. 7"), coloured by its band. */
export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <Badge tone={difficultyBand(difficulty).tone}>{difficultyLabel(difficulty)}</Badge>;
}
