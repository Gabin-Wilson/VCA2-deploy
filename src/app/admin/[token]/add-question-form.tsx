"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import type { ActionState, QuestionFormValues } from "@/lib/courses/action-state";

import { addQuestionAction } from "./actions";
import { QuestionFields } from "./question-fields";

const INITIAL_STATE: ActionState = {};

const EMPTY_VALUES: QuestionFormValues = {
  prompt: "",
  choices: [],
  correctIndex: "0",
  explanation: "",
  difficulty: "1",
};

/** Form that adds a hand-written question to the course. */
export function AddQuestionForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(addQuestionAction, INITIAL_STATE);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <QuestionFields idPrefix="add" defaults={state.values ?? EMPTY_VALUES} />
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
