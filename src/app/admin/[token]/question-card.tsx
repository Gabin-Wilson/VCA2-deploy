"use client";

import { useActionState, useState } from "react";

import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AdminAccessFields } from "@/components/teacher/admin-access-fields";
import { ANSWER_FORMAT_BADGE_LABELS } from "@/lib/config/answers";
import type { ActionState, QuestionFormValues } from "@/lib/courses/action-state";
import type { AdminAccess } from "@/lib/courses/admin-access";
import type { Question } from "@/lib/game/types";
import type { LessonSummary } from "@/lib/lessons/types";

import { deleteQuestionAction, updateQuestionAction } from "./actions";
import { QuestionFields } from "./question-fields";

const INITIAL_STATE: ActionState = {};

function toFormValues(question: Question): QuestionFormValues {
  return {
    prompt: question.prompt,
    choices: question.choices,
    correctIndex: String(question.correctIndex),
    explanation: question.explanation,
    difficulty: String(question.difficulty),
    lessonId: question.lessonId ?? "",
    choiceExplanations: question.choiceExplanations,
  };
}

/** Props of {@link QuestionCard}. */
export interface QuestionCardProps {
  access: AdminAccess;
  question: Question;
  /** Lessons of the course, to name the question's notion and change it. */
  lessons: readonly LessonSummary[];
}

/**
 * One question of the course: read view with the correct answer marked, an
 * inline edit form, and a two-step delete (the first click asks to confirm).
 */
export function QuestionCard({ access, question, lessons }: QuestionCardProps) {
  const formatLabel = ANSWER_FORMAT_BADGE_LABELS[question.answerFormat];
  const lesson = lessons.find((item) => item.id === question.lessonId);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const [updateState, updateAction, updating] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await updateQuestionAction(previous, formData);
      if (result.saved) setEditing(false);
      return result;
    },
    INITIAL_STATE,
  );
  const [deleteState, deleteAction, deleting] = useActionState(deleteQuestionAction, INITIAL_STATE);

  if (editing) {
    return (
      <Card>
        <form action={updateAction} className="flex flex-col gap-4">
          <AdminAccessFields access={access} />
          <input type="hidden" name="questionId" value={question.id} />
          <QuestionFields
            idPrefix={`edit-${question.id}`}
            defaults={updateState.values ?? toFormValues(question)}
            lessons={lessons}
          />
          {updateState.error ? (
            <p role="alert" className="text-danger">
              {updateState.error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={updating}>
              {updating ? "Enregistrement…" : "Enregistrer"}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Annuler
            </Button>
          </div>
        </form>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">{question.prompt}</p>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          {formatLabel ? <Badge>{formatLabel}</Badge> : null}
          <DifficultyBadge difficulty={question.difficulty} />
        </div>
      </div>
      <ul className="flex flex-col gap-1">
        {question.choices.map((choice, index) => (
          <li
            key={index}
            className={index === question.correctIndex ? "font-semibold text-success" : undefined}
          >
            {String.fromCharCode(65 + index)}. {choice}
            {index === question.correctIndex ? " (bonne réponse)" : null}
            {question.choiceExplanations[index] ? (
              <span className="block pl-5 text-sm font-normal text-muted-foreground">
                {question.choiceExplanations[index]}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      {question.explanation ? (
        <p className="text-sm text-muted-foreground">{question.explanation}</p>
      ) : null}
      <p className="text-sm">
        <span className="font-medium">Notion : </span>
        {lesson ? lesson.title : <span className="text-muted-foreground">aucune</span>}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => setEditing(true)}>
          Modifier
        </Button>
        {confirmingDelete ? (
          <form action={deleteAction} className="flex flex-wrap items-center gap-2">
            <AdminAccessFields access={access} />
            <input type="hidden" name="questionId" value={question.id} />
            <span className="text-sm">Supprimer cette question ?</span>
            <Button type="submit" variant="danger" disabled={deleting}>
              {deleting ? "Suppression…" : "Oui, supprimer"}
            </Button>
            <Button variant="ghost" onClick={() => setConfirmingDelete(false)}>
              Annuler
            </Button>
          </form>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmingDelete(true)}>
            Supprimer
          </Button>
        )}
      </div>
      {deleteState.error ? (
        <p role="alert" className="text-danger">
          {deleteState.error}
        </p>
      ) : null}
    </Card>
  );
}
