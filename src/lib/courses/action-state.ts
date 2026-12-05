/** Raw values of the question form, echoed back so an invalid submission keeps what was typed. */
export interface QuestionFormValues {
  prompt: string;
  choices: string[];
  correctIndex: string;
  explanation: string;
  difficulty: string;
  /** Id of the lesson, or `""` for none. */
  lessonId: string;
  /** Why each choice is right or wrong; empty strings when left blank. */
  choiceExplanations: string[];
}

/** Raw values of the lesson form; key points are one per line. */
export interface LessonFormValues {
  title: string;
  summary: string;
  keyPoints: string;
  example: string;
  pitfall: string;
}

/**
 * State returned by teacher server actions to forms using `useActionState`.
 * `error` is a French message safe to show; `saved` flags a successful save;
 * `values` echoes the submitted form (question by default) after a
 * validation error.
 */
export interface ActionState<V = QuestionFormValues> {
  error?: string;
  saved?: boolean;
  values?: V;
}
