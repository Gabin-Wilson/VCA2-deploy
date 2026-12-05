"use client";

import { LessonSheet } from "@/components/lessons/lesson-sheet";
import type { AnswerResult } from "@/lib/game/types";

/** Props of {@link AnswerFeedback}. */
export interface AnswerFeedbackProps {
  /** The server's verdict. */
  result: AnswerResult;
  /** Index of the choice the student picked. */
  choice: number;
  /** Choices of the question, to name the picked one. */
  choices: readonly string[];
}

/**
 * What a mini-game shows under a verdict: the explanation of the right
 * answer, why the picked choice was wrong, and a button that opens the
 * lesson ("notion") of the question. After a mistake the lesson is the main
 * action; after a right answer it stays available, more discreetly.
 */
export function AnswerFeedback({ result, choice, choices }: AnswerFeedbackProps) {
  const whyWrong = !result.correct && result.choiceExplanation ? result.choiceExplanation : "";

  return (
    <div className="flex flex-col gap-3">
      {result.explanation ? (
        <section
          aria-label="Explication"
          className="flex gap-3 rounded-md bg-primary-soft p-4 sm:p-5"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="mt-0.5 size-6 shrink-0 text-primary-strong"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
            <path d="M9 18h6" />
            <path d="M10 22h4" />
          </svg>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-bold text-primary-strong">Explication</p>
            <p className="text-lg leading-7">{result.explanation}</p>
          </div>
        </section>
      ) : null}
      {whyWrong ? (
        <p className="rounded-md bg-danger-soft p-4 leading-7">
          <span className="font-bold">Pourquoi pas « {choices[choice]} » : </span>
          {whyWrong}
        </p>
      ) : null}
      {result.lesson ? (
        <LessonSheet
          lesson={result.lesson}
          label={result.correct ? "Voir la notion" : `Revoir la notion : ${result.lesson.title}`}
          buttonStyle={{ variant: result.correct ? "ghost" : "secondary", fullWidth: true }}
        />
      ) : null}
    </div>
  );
}
