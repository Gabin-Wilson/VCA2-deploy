"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { AdminAccessFields } from "@/components/teacher/admin-access-fields";
import type { ActionState } from "@/lib/courses/action-state";
import type { AdminAccess } from "@/lib/courses/admin-access";
import type { CourseRow } from "@/lib/supabase/types";

import { saveCourseAction, setStatusAction } from "./actions";

const INITIAL_STATE: ActionState = {};

/** Props of {@link PublishControl}. */
export interface PublishControlProps {
  access: AdminAccess;
  status: CourseRow["status"];
  visibility: CourseRow["visibility"];
  questionCount: number;
  /** Whether the course belongs to an account: only those can be listed in the library. */
  canBePublic: boolean;
}

/**
 * Publication box: a "Visible dans la bibliothèque" checkbox (owned courses
 * only) and "Enregistrer", which publishes the course so students can join it
 * with its code and saves the library choice. A published course can go back
 * to draft. Saving needs at least one question.
 */
export function PublishControl({
  access,
  status,
  visibility,
  questionCount,
  canBePublic,
}: PublishControlProps) {
  const [state, action, pending] = useActionState(saveCourseAction, INITIAL_STATE);
  const [draftState, draftAction, draftPending] = useActionState(setStatusAction, INITIAL_STATE);
  const published = status === "published";
  const blocked = questionCount === 0;

  return (
    <div className="flex flex-col gap-3">
      {/* The key resets the checkbox when the saved visibility changes. */}
      <form key={visibility} action={action} className="flex flex-col gap-3">
        <AdminAccessFields access={access} />
        {canBePublic ? (
          <label className="flex min-h-11 items-start gap-3">
            <input
              type="checkbox"
              name="public"
              defaultChecked={visibility === "public"}
              className="mt-1 size-5 shrink-0 accent-primary"
            />
            <span className="flex flex-col">
              <span className="font-medium">Visible dans la bibliothèque</span>
              <span className="text-sm text-muted-foreground">
                Sinon, le cours reste privé : on le rejoint seulement avec son code.
              </span>
            </span>
          </label>
        ) : null}
        <Button type="submit" size="lg" disabled={pending || blocked}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {blocked ? (
          <p className="text-sm text-muted-foreground">
            Ajoute au moins une question pour pouvoir enregistrer.
          </p>
        ) : null}
        {state.error ? (
          <p role="alert" className="text-danger">
            {state.error}
          </p>
        ) : null}
        {state.saved ? (
          <p role="status" className="text-success">
            Cours enregistré.
          </p>
        ) : null}
      </form>
      {published ? (
        <form action={draftAction} className="flex flex-col gap-2">
          <AdminAccessFields access={access} />
          <input type="hidden" name="status" value="draft" />
          <Button type="submit" variant="ghost" disabled={draftPending} className="self-start">
            Repasser en brouillon
          </Button>
          <p className="text-sm text-muted-foreground">
            En brouillon, les élèves ne peuvent plus rejoindre le cours.
          </p>
          {draftState.error ? (
            <p role="alert" className="text-danger">
              {draftState.error}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
