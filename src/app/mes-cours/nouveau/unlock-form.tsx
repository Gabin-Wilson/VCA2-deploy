"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import type { ActionState } from "@/lib/courses/action-state";

import { unlockCourseCreationAction } from "./actions";

const INITIAL_STATE: ActionState = {};

/** Access code form that unlocks course creation for the signed-in account. */
export function UnlockForm() {
  const [state, action, pending] = useActionState(unlockCourseCreationAction, INITIAL_STATE);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="Code d'accès"
        htmlFor="accessCode"
        hint="Demandé une seule fois pour créer et dupliquer des cours."
      >
        <Input
          id="accessCode"
          name="accessCode"
          type="password"
          required
          autoComplete="off"
          aria-describedby={state.error ? "access-code-error" : undefined}
          aria-invalid={state.error ? true : undefined}
        />
      </Field>
      {state.error ? (
        <p id="access-code-error" role="alert" className="text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" fullWidth disabled={pending}>
        {pending ? "Vérification…" : "Débloquer la création"}
      </Button>
    </form>
  );
}
