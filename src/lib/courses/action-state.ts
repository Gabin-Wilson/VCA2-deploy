/** Raw values of the question form, echoed back so an invalid submission keeps what was typed. */
export interface QuestionFormValues {
  prompt: string;
  choices: string[];
  correctIndex: string;
  explanation: string;
  difficulty: string;
}

/**
 * State returned by teacher server actions to forms using `useActionState`.
 * `error` is a French message safe to show; `saved` flags a successful save;
 * `values` echoes the submitted question form after a validation error.
 */
export interface ActionState {
  error?: string;
  saved?: boolean;
  values?: QuestionFormValues;
}
