import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { difficultyLabel } from "@/components/ui/badge";
import { MAX_CHOICE_LENGTH, MAX_EXPLANATION_LENGTH, MAX_PROMPT_LENGTH } from "@/lib/config/courses";
import { CHOICES_PER_QUESTION, DIFFICULTY_LEVELS } from "@/lib/config/generation";
import { MAX_CHOICE_EXPLANATION_LENGTH } from "@/lib/config/lessons";
import { difficultyBand } from "@/lib/game/difficulties";
import type { QuestionFormValues } from "@/lib/courses/action-state";
import type { LessonSummary } from "@/lib/lessons/types";

/** Props of {@link QuestionFields}. */
export interface QuestionFieldsProps {
  /** Prefix that keeps element ids unique when several forms share a page. */
  idPrefix: string;
  /** Initial values; also what the form returns to after a successful submit. */
  defaults: QuestionFormValues;
  /** Lessons of the course, offered as the question's notion. */
  lessons: readonly LessonSummary[];
}

/** Letter shown beside a choice: A, B, C, D. */
function choiceLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

/**
 * The inputs shared by the add and edit forms: prompt, four choices with a
 * radio marking the correct one, explanation, difficulty, lesson, and the
 * optional explanation of each choice. Field names match what the server
 * actions read.
 */
export function QuestionFields({ idPrefix, defaults, lessons }: QuestionFieldsProps) {
  const hasChoiceExplanations = defaults.choiceExplanations.some((text) => text.trim() !== "");
  return (
    <div className="flex flex-col gap-4">
      <Field label="Énoncé" htmlFor={`${idPrefix}-prompt`}>
        <Textarea
          id={`${idPrefix}-prompt`}
          name="prompt"
          required
          maxLength={MAX_PROMPT_LENGTH}
          defaultValue={defaults.prompt}
        />
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Choix (coche la bonne réponse)</legend>
        {Array.from({ length: CHOICES_PER_QUESTION }, (_, index) => (
          <div key={index} className="flex items-center gap-3">
            <input
              type="radio"
              name="correctIndex"
              value={index}
              required
              defaultChecked={defaults.correctIndex === String(index)}
              aria-label={`Le choix ${choiceLetter(index)} est la bonne réponse`}
              className="size-6 shrink-0 accent-primary"
            />
            <Input
              name={`choice${index}`}
              required
              maxLength={MAX_CHOICE_LENGTH}
              defaultValue={defaults.choices[index] ?? ""}
              aria-label={`Choix ${choiceLetter(index)}`}
              placeholder={`Choix ${choiceLetter(index)}`}
            />
          </div>
        ))}
      </fieldset>

      <Field
        label="Explication (facultative)"
        htmlFor={`${idPrefix}-explanation`}
        hint="Affichée à l'élève après sa réponse."
      >
        <Textarea
          id={`${idPrefix}-explanation`}
          name="explanation"
          maxLength={MAX_EXPLANATION_LENGTH}
          defaultValue={defaults.explanation}
        />
      </Field>

      <Field label="Difficulté" htmlFor={`${idPrefix}-difficulty`}>
        <Select id={`${idPrefix}-difficulty`} name="difficulty" defaultValue={defaults.difficulty}>
          {DIFFICULTY_LEVELS.map((level) => (
            <option key={level} value={level}>
              {difficultyLabel(level)} · {difficultyBand(level).label}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Notion"
        htmlFor={`${idPrefix}-lesson`}
        hint="Fiche proposée à l'élève quand il se trompe."
      >
        <Select id={`${idPrefix}-lesson`} name="lessonId" defaultValue={defaults.lessonId}>
          <option value="">Aucune notion</option>
          {lessons.map((lesson) => (
            <option key={lesson.id} value={lesson.id}>
              {lesson.title}
            </option>
          ))}
        </Select>
      </Field>

      <details open={hasChoiceExplanations} className="flex flex-col gap-3">
        <summary className="cursor-pointer text-sm font-medium">
          Pourquoi chaque choix est juste ou faux (facultatif)
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          {Array.from({ length: CHOICES_PER_QUESTION }, (_, index) => (
            <Field
              key={index}
              label={`Choix ${choiceLetter(index)}`}
              htmlFor={`${idPrefix}-choice-explanation-${index}`}
            >
              <Input
                id={`${idPrefix}-choice-explanation-${index}`}
                name={`choiceExplanation${index}`}
                maxLength={MAX_CHOICE_EXPLANATION_LENGTH}
                defaultValue={defaults.choiceExplanations[index] ?? ""}
              />
            </Field>
          ))}
        </div>
      </details>
    </div>
  );
}
