"use client";

import { useRef } from "react";

import { Button, type ButtonStyleOptions } from "@/components/ui/button";
import type { Lesson } from "@/lib/lessons/types";

import { LessonContent } from "./lesson-content";

/** Props of {@link LessonSheet}. */
export interface LessonSheetProps {
  lesson: Lesson;
  /** Text of the button that opens the sheet. */
  label: string;
  /** Style of the opening button. */
  buttonStyle?: ButtonStyleOptions;
}

/**
 * A button that opens a lesson in a modal sheet over the current screen: a
 * bottom sheet on phones, a centred dialog on wider screens. The native
 * `<dialog>` keeps focus inside and closes with Escape, so a game in progress
 * stays where it was.
 */
export function LessonSheet({ lesson, label, buttonStyle }: LessonSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = `lesson-sheet-${lesson.id}`;

  return (
    <>
      <Button {...buttonStyle} onClick={() => dialogRef.current?.showModal()}>
        {label}
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        // A click on the backdrop lands on the dialog itself: close like Escape.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-full rounded-t-2xl border border-border bg-card p-0 text-foreground backdrop:bg-black/60 sm:m-auto sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-muted-foreground">Notion à revoir</p>
              <h2 id={titleId} className="text-xl font-semibold">
                {lesson.title}
              </h2>
            </div>
            <Button
              variant="ghost"
              aria-label="Fermer la fiche"
              onClick={() => dialogRef.current?.close()}
            >
              ✕
            </Button>
          </div>
          <LessonContent lesson={lesson} hideTitle />
          <Button size="lg" fullWidth onClick={() => dialogRef.current?.close()}>
            J&apos;ai compris
          </Button>
        </div>
      </dialog>
    </>
  );
}
