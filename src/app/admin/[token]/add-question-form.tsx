"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { AdminAccessFields } from "@/components/teacher/admin-access-fields";
import { DEFAULT_QUESTION_DIFFICULTY } from "@/lib/config/generation";
import type { ActionState, QuestionFormValues } from "@/lib/courses/action-state";
import type { AdminAccess } from "@/lib/courses/admin-access";
import type { LessonSummary } from "@/lib/lessons/types";

import { addQuestionAction } from "./actions";
import { QuestionFields } from "./question-fields";

const INITIAL_STATE: ActionState = {};

const EMPTY_VALUES: QuestionFormValues = {
  prompt: "",
  choices: [],
  correctIndex: "0",
  explanation: "",
  difficulty: String(DEFAULT_QUESTION_DIFFICULTY),
  lessonId: "",
  choiceExplanations: [],
};

/** Form that adds a hand-written question to the course. */
export function AddQuestionForm({
  access,
  lessons,
}: {
  access: AdminAccess;
  lessons: readonly LessonSummary[];
}) {
  const [state, action, pending] = useActionState(addQuestionAction, INITIAL_STATE);

  return (
    <form action={action} className="flex flex-col gap-4">
      <AdminAccessFields access={access} />
      <QuestionFields idPrefix="add" defaults={state.values ?? EMPTY_VALUES} lessons={lessons} />
      {state.error ? (
        <p role="alert" className="text-danger">
          {state.error}
        </p>
      ) : null}
      {state.saved ? (
        <p role="status" className="text-success">
          Question ajoutée.
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Ajout…" : "Ajouter la question"}
      </Button>
    </form>
  );
}
