"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/courses/action-state";

import { forkCourseAction } from "./actions";

const INITIAL_STATE: ActionState = {};

/** Duplicates a public course into the signed-in teacher's courses. */
export function ForkButton({ sourceId, title }: { sourceId: string; title: string }) {
  const [state, action, pending] = useActionState(forkCourseAction, INITIAL_STATE);

  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="sourceId" value={sourceId} />
      <Button
        type="submit"
        variant="secondary"
        fullWidth
        disabled={pending}
        aria-label={`Dupliquer « ${title} » dans mes cours`}
      >
        {pending ? "Duplication…" : "Dupliquer"}
      </Button>
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
