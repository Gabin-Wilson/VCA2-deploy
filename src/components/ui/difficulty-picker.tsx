"use client";

import type { CSSProperties } from "react";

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

/**
 * The two range inputs are stacked on the same track: the inputs themselves let
 * the pointer through and only their thumbs catch it, so each thumb can be
 * dragged on its own. Their own tracks are hidden: the picker draws one track.
 */
const THUMB_INPUT_CLASSES = [
  "pointer-events-none absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent",
  "disabled:cursor-default focus-visible:outline-none",
  "[&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent",
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none",
  "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-card [&::-webkit-slider-thumb]:bg-primary",
  "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-6",
  "[&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-card [&::-moz-range-thumb]:bg-primary",
  "[&:focus-visible::-webkit-slider-thumb]:outline-2 [&:focus-visible::-webkit-slider-thumb]:outline-offset-2 [&:focus-visible::-webkit-slider-thumb]:outline-primary-strong",
  "[&:focus-visible::-moz-range-thumb]:outline-2 [&:focus-visible::-moz-range-thumb]:outline-offset-2 [&:focus-visible::-moz-range-thumb]:outline-primary-strong",
].join(" ");

/** Diameter of a thumb (size-6): the thumb centres run from half of it to the width minus half of it. */
const THUMB_SIZE = "1.5rem";

/** Horizontal position of a thumb centre for a level, as a CSS length. */
function thumbCenter(level: number): string {
  const ratio = (level - DIFFICULTY_MIN) / (DIFFICULTY_MAX - DIFFICULTY_MIN);
  return `calc(${THUMB_SIZE} / 2 + (100% - ${THUMB_SIZE}) * ${ratio})`;
}

/**
 * Choice of a range of difficulty levels on one slider with two thumbs, the
 * minimum and the maximum, and a readout such as "Niv. 2 à 7". Each thumb is a
 * native range input, so keyboard (arrows, Home, End) and touch work as usual.
 * A thumb stops at the other one, so the choice is never empty.
 */
export function DifficultyPicker({
  legend,
  hint,
  value,
  onChange,
  disabled,
}: DifficultyPickerProps) {
  const { min, max } = levelRange(value);
  // When both thumbs meet at the top of the scale, the minimum must be on top so
  // it can be pulled back down; elsewhere the maximum stays on top.
  const minOnTop = min > (DIFFICULTY_MIN + DIFFICULTY_MAX) / 2;
  const fill: CSSProperties = { left: thumbCenter(min), right: `calc(100% - ${thumbCenter(max)})` };

  return (
    <fieldset className="flex flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-bold">{legend}</legend>
      <div className="flex items-center gap-4">
        <div className="relative h-11 flex-1 has-[:disabled]:opacity-60">
          <span
            aria-hidden="true"
            className="absolute inset-x-3 top-1/2 h-1.5 -translate-y-1/2 rounded-sm bg-border"
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-sm bg-primary"
            style={fill}
          />
          <input
            type="range"
            aria-label="Niveau minimum"
            aria-valuetext={`Niv. ${min}`}
            min={DIFFICULTY_MIN}
            max={DIFFICULTY_MAX}
            step={1}
            value={min}
            onChange={(event) => {
              // The minimum stops at the maximum.
              const next = Math.min(Number(event.target.value), max) as Difficulty;
              onChange(levelsBetween(next, max));
            }}
            className={`${THUMB_INPUT_CLASSES} ${minOnTop ? "z-20" : "z-10"}`}
          />
          <input
            type="range"
            aria-label="Niveau maximum"
            aria-valuetext={`Niv. ${max}`}
            min={DIFFICULTY_MIN}
            max={DIFFICULTY_MAX}
            step={1}
            value={max}
            onChange={(event) => {
              // The maximum stops at the minimum.
              const next = Math.max(Number(event.target.value), min) as Difficulty;
              onChange(levelsBetween(min, next));
            }}
            className={`${THUMB_INPUT_CLASSES} ${minOnTop ? "z-10" : "z-20"}`}
          />
        </div>
        <output className="w-24 shrink-0 text-right text-sm font-bold text-primary-strong">
          Niv. {min} à {max}
        </output>
      </div>
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </fieldset>
  );
}
