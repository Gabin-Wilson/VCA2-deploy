/**
 * State returned by the sign-in and sign-up server actions to forms using
 * `useActionState`. `error` is a French message safe to show; the other
 * fields echo what was typed (never the password), since React resets the
 * form after each submission.
 */
export interface AuthFormState {
  error?: string;
  email?: string;
  displayName?: string;
}
