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
      {whyWrong ? (
        <p className="rounded-lg border border-danger/30 bg-danger/10 p-3">
          <span className="font-semibold">« {choices[choice]} » : </span>
          {whyWrong}
        </p>
      ) : null}
      {result.explanation ? <p className="text-muted-foreground">{result.explanation}</p> : null}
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
