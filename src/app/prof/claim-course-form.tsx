"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import type { ActionState } from "@/lib/courses/action-state";

import { claimCourseAction } from "./actions";

const INITIAL_STATE: ActionState = {};

/**
 * Attaches a course managed by its admin link to the signed-in account. With
 * `presetToken` (on the admin link page) it is a single button; without, the
 * teacher pastes the link.
 */
export function ClaimCourseForm({ presetToken }: { presetToken?: string }) {
  const [state, action, pending] = useActionState(claimCourseAction, INITIAL_STATE);

  return (
    <form action={action} className="flex flex-col gap-3">
      {presetToken ? (
        <input type="hidden" name="adminLink" value={presetToken} />
      ) : (
        <Field
          label="Lien d'administration"
          htmlFor="adminLink"
          hint="Le lien secret reçu à la création d'un cours, avant les comptes."
        >
          <Input
            id="adminLink"
            name="adminLink"
            required
            autoComplete="off"
            spellCheck={false}
            placeholder="https://…/admin/…"
          />
        </Field>
      )}
      {state.error ? (
        <p role="alert" className="text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" variant="secondary" disabled={pending} className="self-start">
        {pending ? "Rattachement…" : "Rattacher à mon compte"}
      </Button>
    </form>
  );
}
