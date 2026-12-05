"use client";

import { useActionState, useState } from "react";

import { LessonContent } from "@/components/lessons/lesson-content";
import { AdminAccessFields } from "@/components/teacher/admin-access-fields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/input";
import { MAX_COURSE_OVERVIEW_LENGTH } from "@/lib/config/lessons";
import type { ActionState, LessonFormValues } from "@/lib/courses/action-state";
import type { AdminAccess } from "@/lib/courses/admin-access";
import type { Lesson } from "@/lib/lessons/types";

import {
  addLessonAction,
  deleteLessonAction,
  updateLessonAction,
  updateOverviewAction,
} from "./actions";
import { LessonFields } from "./lesson-fields";

const EMPTY_LESSON: LessonFormValues = {
  title: "",
  summary: "",
  keyPoints: "",
  example: "",
  pitfall: "",
};

function toFormValues(lesson: Lesson): LessonFormValues {
  return {
    title: lesson.title,
    summary: lesson.summary,
    keyPoints: lesson.keyPoints.join("\n"),
    example: lesson.example,
    pitfall: lesson.pitfall,
  };
}

/** Props of {@link LessonsSection}. */
export interface LessonsSectionProps {
  access: AdminAccess;
  overview: string;
  lessons: Lesson[];
  /** Questions per lesson id, to show which lessons the games reach. */
  questionCounts: Record<string, number>;
}

/**
 * Teacher review of the course menu: the overview and the lessons generated
 * with the questions, each editable and deletable, plus a form to add one.
 */
export function LessonsSection({ access, overview, lessons, questionCounts }: LessonsSectionProps) {
  return (
    <section aria-labelledby="lessons-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="lessons-title" className="font-display text-xl font-semibold">
          Cours et notions ({lessons.length})
        </h2>
        <p className="text-muted-foreground">
          Les élèves lisent ces fiches dans le menu « Le cours » et après une mauvaise réponse.
          L&apos;IA les rédige avec les questions ; relis-les comme les questions.
        </p>
      </div>

      <OverviewForm access={access} overview={overview} />

      {lessons.length === 0 ? (
        <p className="text-muted-foreground">
          Aucune notion pour l&apos;instant. La prochaine génération en créera, ou ajoute-en une à
          la main.
        </p>
      ) : (
        <ol className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {lessons.map((lesson, index) => (
            <li key={lesson.id}>
              <LessonCard
                access={access}
                lesson={lesson}
                number={index + 1}
                questionCount={questionCounts[lesson.id] ?? 0}
              />
            </li>
          ))}
        </ol>
      )}

      <details>
        <summary className="cursor-pointer font-medium">Ajouter une notion</summary>
        <Card className="mt-3">
          <AddLessonForm access={access} />
        </Card>
      </details>
    </section>
  );
}

function OverviewForm({ access, overview }: { access: AdminAccess; overview: string }) {
  const [state, action, pending] = useActionState<ActionState<string>, FormData>(
    updateOverviewAction,
    {},
  );
  return (
    <Card>
      <form action={action} className="flex flex-col gap-3">
        <AdminAccessFields access={access} />
        <Field
          label="Synthèse du cours"
          htmlFor="course-overview"
          hint="Affichée en tête du menu « Le cours ». Vide : aucune synthèse."
        >
          <Textarea
            id="course-overview"
            name="overview"
            maxLength={MAX_COURSE_OVERVIEW_LENGTH}
            defaultValue={state.values ?? overview}
            className="min-h-32"
          />
        </Field>
        {state.error ? (
          <p role="alert" className="text-danger">
            {state.error}
          </p>
        ) : null}
        {state.saved ? (
          <p role="status" className="text-success">
            Synthèse enregistrée.
          </p>
        ) : null}
        <Button type="submit" variant="secondary" disabled={pending} className="self-start">
          {pending ? "Enregistrement…" : "Enregistrer la synthèse"}
        </Button>
      </form>
    </Card>
  );
}

function LessonCard({
  access,
  lesson,
  number,
  questionCount,
}: {
  access: AdminAccess;
  lesson: Lesson;
  number: number;
  questionCount: number;
}) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [updateState, updateAction, updating] = useActionState(
    async (previous: ActionState<LessonFormValues>, formData: FormData) => {
      const result = await updateLessonAction(previous, formData);
      if (result.saved) setEditing(false);
      return result;
    },
    {},
  );
  const [deleteState, deleteAction, deleting] = useActionState(deleteLessonAction, {});

  if (editing) {
    return (
      <Card>
        <form action={updateAction} className="flex flex-col gap-4">
          <AdminAccessFields access={access} />
          <input type="hidden" name="lessonId" value={lesson.id} />
          <LessonFields
            idPrefix={`lesson-${lesson.id}`}
            defaults={updateState.values ?? toFormValues(lesson)}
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
      <details>
        <summary className="cursor-pointer">
          <span className="font-semibold">
            {number}. {lesson.title}
          </span>{" "}
          <span className="text-sm text-muted-foreground">
            ({questionCount} question{questionCount > 1 ? "s" : ""})
          </span>
        </summary>
        <div className="mt-3">
          <LessonContent lesson={lesson} hideTitle />
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => setEditing(true)}>
          Modifier
        </Button>
        {confirmingDelete ? (
          <form action={deleteAction} className="flex flex-wrap items-center gap-2">
            <AdminAccessFields access={access} />
            <input type="hidden" name="lessonId" value={lesson.id} />
            <span className="text-sm">Supprimer cette notion ? Ses questions restent.</span>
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

function AddLessonForm({ access }: { access: AdminAccess }) {
  const [state, action, pending] = useActionState(addLessonAction, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <AdminAccessFields access={access} />
      <LessonFields idPrefix="add-lesson" defaults={state.values ?? EMPTY_LESSON} />
      {state.error ? (
        <p role="alert" className="text-danger">
          {state.error}
        </p>
      ) : null}
      {state.saved ? (
        <p role="status" className="text-success">
          Notion ajoutée.
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Ajout…" : "Ajouter la notion"}
      </Button>
    </form>
  );
}
