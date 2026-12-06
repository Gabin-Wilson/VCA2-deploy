"use client";

import { useId } from "react";

import { DIFFICULTY_MAX, DIFFICULTY_MIN } from "@/lib/config/generation";
import type { Difficulty } from "@/lib/config/game";
import { levelRange, levelsBetween } from "@/lib/game/difficulties";

/** Props of {@link DifficultyPicker}. */
export interface DifficultyPickerProps {
  legend: string;
  hint?: string;
  /** Levels currently chosen. */
  value: readonly Difficulty[];
  /** Called with every level from the chosen minimum to the chosen maximum. */
  onChange: (levels: Difficulty[]) => void;
  disabled?: boolean;
}

const RANGE_CLASSES =
  "h-11 w-full cursor-pointer accent-primary disabled:cursor-default disabled:opacity-60";

/**
 * Choice of a range of difficulty levels with two native sliders, "Niveau min"
 * and "Niveau max", and a readout such as "Niv. 2 à 7". The sliders are
 * separate rather than overlaid, which stays reliable under a finger. The
 * minimum never goes above the maximum, so the choice is never empty.
 */
export function DifficultyPicker({
  legend,
  hint,
  value,
  onChange,
  disabled,
}: DifficultyPickerProps) {
  const id = useId();
  const { min, max } = levelRange(value);
  return (
    <fieldset className="flex flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-bold">{legend}</legend>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-min`} className="text-sm text-muted-foreground">
          Niveau min
        </label>
        <input
          id={`${id}-min`}
          type="range"
          min={DIFFICULTY_MIN}
          max={DIFFICULTY_MAX}
          step={1}
          value={min}
          onChange={(event) => {
            const next = Number(event.target.value) as Difficulty;
            // Pushing min past max drags max along, so min <= max always holds.
            onChange(levelsBetween(next, Math.max(next, max) as Difficulty));
          }}
          className={RANGE_CLASSES}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-max`} className="text-sm text-muted-foreground">
          Niveau max
        </label>
        <input
          id={`${id}-max`}
          type="range"
          min={DIFFICULTY_MIN}
          max={DIFFICULTY_MAX}
          step={1}
          value={max}
          onChange={(event) => {
            const next = Number(event.target.value) as Difficulty;
            onChange(levelsBetween(Math.min(next, min) as Difficulty, next));
          }}
          className={RANGE_CLASSES}
        />
      </div>
      <output className="text-sm font-bold text-primary-strong">
        Niv. {min} à {max}
      </output>
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </fieldset>
  );
}
