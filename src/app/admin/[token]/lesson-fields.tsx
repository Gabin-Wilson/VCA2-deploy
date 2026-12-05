import { Field, Input, Textarea } from "@/components/ui/input";
import {
  MAX_LESSON_EXAMPLE_LENGTH,
  MAX_LESSON_KEY_POINTS,
  MAX_LESSON_PITFALL_LENGTH,
  MAX_LESSON_SUMMARY_LENGTH,
  MAX_LESSON_TITLE_LENGTH,
} from "@/lib/config/lessons";
import type { LessonFormValues } from "@/lib/courses/action-state";

/** Props of {@link LessonFields}. */
export interface LessonFieldsProps {
  /** Prefix that keeps element ids unique when several forms share a page. */
  idPrefix: string;
  defaults: LessonFormValues;
}

/**
 * The inputs shared by the add and edit lesson forms. Key points are typed
 * one per line. Field names match what the server actions read.
 */
export function LessonFields({ idPrefix, defaults }: LessonFieldsProps) {
  return (
    <div className="flex flex-col gap-4">
      <Field label="Titre de la notion" htmlFor={`${idPrefix}-title`}>
        <Input
          id={`${idPrefix}-title`}
          name="title"
          required
          maxLength={MAX_LESSON_TITLE_LENGTH}
          defaultValue={defaults.title}
        />
      </Field>
      <Field label="Résumé" htmlFor={`${idPrefix}-summary`}>
        <Textarea
          id={`${idPrefix}-summary`}
          name="summary"
          required
          maxLength={MAX_LESSON_SUMMARY_LENGTH}
          defaultValue={defaults.summary}
        />
      </Field>
      <Field
        label="Points clés"
        htmlFor={`${idPrefix}-key-points`}
        hint={`Un point par ligne, ${MAX_LESSON_KEY_POINTS} au plus.`}
      >
        <Textarea
          id={`${idPrefix}-key-points`}
          name="keyPoints"
          defaultValue={defaults.keyPoints}
        />
      </Field>
      <Field label="Exemple (facultatif)" htmlFor={`${idPrefix}-example`}>
        <Textarea
          id={`${idPrefix}-example`}
          name="example"
          maxLength={MAX_LESSON_EXAMPLE_LENGTH}
          defaultValue={defaults.example}
        />
      </Field>
      <Field label="Piège fréquent (facultatif)" htmlFor={`${idPrefix}-pitfall`}>
        <Textarea
          id={`${idPrefix}-pitfall`}
          name="pitfall"
          maxLength={MAX_LESSON_PITFALL_LENGTH}
          defaultValue={defaults.pitfall}
        />
      </Field>
    </div>
  );
}
