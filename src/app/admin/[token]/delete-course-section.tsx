"use client";

import { useActionState, useState } from "react";

import { AdminAccessFields } from "@/components/teacher/admin-access-fields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ActionState } from "@/lib/courses/action-state";
import type { AdminAccess } from "@/lib/courses/admin-access";

import { deleteCourseAction } from "./actions";

const INITIAL_STATE: ActionState<string> = {};

/** Props of {@link DeleteCourseSection}. */
export interface DeleteCourseSectionProps {
  access: AdminAccess;
  title: string;
}

/**
 * "Supprimer le cours": a first button opens a confirmation that says what
 * goes away, so a single slip of the finger deletes nothing. Deletion is
 * final; the action then leaves the page.
 */
export function DeleteCourseSection({ access, title }: DeleteCourseSectionProps) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(deleteCourseAction, INITIAL_STATE);

  return (
    <section aria-labelledby="delete-course-title" className="flex flex-col gap-4">
      <h2 id="delete-course-title" className="font-display text-xl font-semibold">
        Supprimer le cours
      </h2>
      <Card className="flex flex-col gap-4">
        {confirming ? (
          <form action={action} className="flex flex-col gap-4">
            <AdminAccessFields access={access} />
            <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger">
              Supprimer « <span className="font-bold">{title}</span> » ? Questions, notions,
              documents, élèves et classement seront effacés. C&apos;est définitif.
            </p>
            {state.error ? (
              <p role="alert" className="text-danger">
                {state.error}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="danger" disabled={pending}>
                {pending ? "Suppression…" : "Supprimer définitivement"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() => setConfirming(false)}
              >
                Annuler
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="text-muted-foreground">
              Efface le cours et tout son contenu. Les copies faites par d&apos;autres professeurs
              restent.
            </p>
            <Button variant="secondary" className="self-start" onClick={() => setConfirming(true)}>
              Supprimer le cours…
            </Button>
          </>
        )}
      </Card>
    </section>
  );
}
