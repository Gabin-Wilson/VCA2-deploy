"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { AdminAccessFields } from "@/components/teacher/admin-access-fields";
import type { ActionState } from "@/lib/courses/action-state";
import type { AdminAccess } from "@/lib/courses/admin-access";
import type { CourseRow } from "@/lib/supabase/types";

import { setStatusAction } from "./actions";

const INITIAL_STATE: ActionState = {};

/** Props of {@link PublishControl}. */
export interface PublishControlProps {
  access: AdminAccess;
  status: CourseRow["status"];
  questionCount: number;
}

/** Publishes the course, or takes it back to draft. Publishing needs a question. */
export function PublishControl({ access, status, questionCount }: PublishControlProps) {
  const [state, action, pending] = useActionState(setStatusAction, INITIAL_STATE);
  const publishing = status === "draft";
  const blocked = publishing && questionCount === 0;

  return (
    <form action={action} className="flex flex-col gap-2">
      <AdminAccessFields access={access} />
      <input type="hidden" name="status" value={publishing ? "published" : "draft"} />
      <Button
        type="submit"
        variant={publishing ? "primary" : "secondary"}
        size="lg"
        disabled={pending || blocked}
      >
        {publishing ? "Publier le cours" : "Repasser en brouillon"}
      </Button>
      {blocked ? (
        <p className="text-sm text-muted-foreground">
          Ajoute au moins une question pour pouvoir publier.
        </p>
      ) : null}
      {!publishing ? (
        <p className="text-sm text-muted-foreground">
          En brouillon, les élèves ne peuvent plus rejoindre le cours.
        </p>
      ) : null}
      {state.error ? (
        <p role="alert" className="text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
