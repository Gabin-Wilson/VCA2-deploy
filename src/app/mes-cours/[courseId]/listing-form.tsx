"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/input";
import {
  LIBRARY_LEVELS,
  LIBRARY_SUBJECTS,
  MAX_COURSE_DESCRIPTION_LENGTH,
} from "@/lib/config/library";

import { updateListingAction } from "./actions";
import type { ListingFormState, ListingFormValues } from "./listing-form-state";

const INITIAL_STATE: ListingFormState = {};

/** Props of {@link ListingForm}. */
export interface ListingFormProps {
  courseId: string;
  /** Saved settings of the course. */
  saved: ListingFormValues;
}

/**
 * Library settings of a course: subject, level, description, duplication. Whether
 * the course is listed is chosen in the publication box ("Rendre public").
 */
export function ListingForm({ courseId, saved }: ListingFormProps) {
  const [state, action, pending] = useActionState(updateListingAction, INITIAL_STATE);
  const values = state.values ?? saved;

  return (
    // The key remounts the fields when the saved settings change, so they
    // show what the server stored after a successful save.
    <form key={JSON.stringify(values)} action={action} className="flex flex-col gap-4">
      <input type="hidden" name="courseId" value={courseId} />

      {/* Visibility is chosen in the publication box; sent back unchanged so the checks
          below (a public course needs a subject and a level) still apply. */}
      <input type="hidden" name="visibility" value={values.visibility} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Matière"
          htmlFor="listing-subject"
          hint="Obligatoire pour un cours visible dans la bibliothèque."
        >
          <Select id="listing-subject" name="subject" defaultValue={values.subject}>
            <option value="">Choisir…</option>
            {LIBRARY_SUBJECTS.map((subject) => (
              <option key={subject.key} value={subject.key}>
                {subject.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Niveau"
          htmlFor="listing-level"
          hint="Obligatoire pour un cours visible dans la bibliothèque."
        >
          <Select id="listing-level" name="level" defaultValue={values.level}>
            <option value="">Choisir…</option>
            {LIBRARY_LEVELS.map((level) => (
              <option key={level.key} value={level.key}>
                {level.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="Description"
        htmlFor="listing-description"
        hint="Facultative : ce que couvre le cours, en une ou deux phrases."
      >
        <Textarea
          id="listing-description"
          name="description"
          maxLength={MAX_COURSE_DESCRIPTION_LENGTH}
          defaultValue={values.description}
        />
      </Field>

      {/* Text sits directly in the label so its accessible name is found. */}
      <label className="grid grid-cols-[auto_1fr] items-start gap-x-3">
        <input
          type="checkbox"
          name="allowRemix"
          defaultChecked={values.allowRemix}
          className="row-span-2 mt-1 size-5 shrink-0 accent-primary"
        />
        <span className="font-medium">Autoriser la duplication</span>
        <span className="text-sm text-muted-foreground">
          Les comptes connectés peuvent copier le cours et ses questions, réponses comprises, pour
          l&apos;adapter à leur classe.
        </span>
      </label>

      {state.error ? (
        <p role="alert" className="text-danger">
          {state.error}
        </p>
      ) : null}
      {state.saved ? (
        <p role="status" className="text-success">
          Réglages enregistrés.
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}
