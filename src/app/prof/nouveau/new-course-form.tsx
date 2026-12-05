"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { MAX_COURSE_TITLE_LENGTH } from "@/lib/config/courses";
import type { ActionState } from "@/lib/courses/action-state";

import { createCourseAction } from "./actions";

const INITIAL_STATE: ActionState = {};

/** Props of {@link NewCourseForm}. */
export interface NewCourseFormProps {
  /** Shows the « Code professeur » field, when the server requires a teacher access code. */
  requireTeacherCode: boolean;
}

/** Title form that creates a course and redirects to its admin page. */
export function NewCourseForm({ requireTeacherCode }: NewCourseFormProps) {
  const [state, action, pending] = useActionState(createCourseAction, INITIAL_STATE);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Titre du cours" htmlFor="title">
        <Input
          id="title"
          name="title"
          required
          maxLength={MAX_COURSE_TITLE_LENGTH}
          placeholder="Ex. La Révolution française"
          aria-describedby={state.error ? "title-error" : undefined}
          aria-invalid={state.error ? true : undefined}
        />
      </Field>
      {requireTeacherCode ? (
        <Field
          label="Code professeur"
          htmlFor="teacherCode"
          hint="Demandé pour créer un cours sur ce site."
        >
          <Input
            id="teacherCode"
            name="teacherCode"
            type="password"
            required
            autoComplete="off"
            aria-describedby={state.error ? "title-error" : undefined}
          />
        </Field>
      ) : null}
      {state.error ? (
        <p id="title-error" role="alert" className="text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" fullWidth disabled={pending}>
        {pending ? "Création…" : "Créer le cours"}
      </Button>
    </form>
  );
}
