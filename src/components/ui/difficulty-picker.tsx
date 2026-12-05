"use client";

import { DIFFICULTY_LEVELS } from "@/lib/config/generation";
import type { Difficulty } from "@/lib/config/game";
import { normalizeDifficulties } from "@/lib/game/difficulties";

import { DIFFICULTY_LABELS } from "./badge";

/** Props of {@link DifficultyPicker}. */
export interface DifficultyPickerProps {
  legend: string;
  hint?: string;
  /** Levels currently chosen. */
  value: readonly Difficulty[];
  onChange: (levels: Difficulty[]) => void;
  disabled?: boolean;
}

/**
 * Choice of difficulty levels as three toggle chips (Facile, Moyen, Difficile),
 * each a real checkbox. The last chosen level cannot be unticked, so the choice
 * is never empty.
 */
export function DifficultyPicker({
  legend,
  hint,
  value,
  onChange,
  disabled,
}: DifficultyPickerProps) {
  return (
    <fieldset className="flex flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {DIFFICULTY_LEVELS.map((level) => {
          const checked = value.includes(level);
          const last = checked && value.length === 1;
          return (
            <label
              key={level}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-2 px-3 font-bold transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary has-[:disabled]:cursor-default has-[:disabled]:opacity-60 ${
                checked
                  ? "border-primary bg-primary-soft text-primary-strong"
                  : "border-border bg-card text-muted-foreground hover:border-border-strong"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                // Keeps at least one level: the last one stays ticked.
                aria-disabled={last || undefined}
                onChange={() => {
                  if (last) return;
                  onChange(
                    normalizeDifficulties(
                      checked ? value.filter((v) => v !== level) : [...value, level],
                    ),
                  );
                }}
                className="sr-only"
              />
              <span aria-hidden="true" className="inline-flex gap-0.5">
                {DIFFICULTY_LEVELS.map((dot) => (
                  <span
                    key={dot}
                    className={`size-1.5 rounded-full bg-current ${dot <= level ? "" : "opacity-30"}`}
                  />
                ))}
              </span>
              {DIFFICULTY_LABELS[level]}
            </label>
          );
        })}
      </div>
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </fieldset>
  );
}
