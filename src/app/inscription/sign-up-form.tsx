"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import type { AuthFormState } from "@/lib/accounts/action-state";
import {
  MAX_DISPLAY_NAME_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/lib/config/accounts";

import { signUpAction } from "./actions";

const INITIAL_STATE: AuthFormState = {};

/** Props of {@link SignUpForm}. */
export interface SignUpFormProps {
  /** Path to open once the account exists. */
  next: string;
  /** Shows the « Code professeur » field, when the server requires a teacher access code. */
  requireTeacherCode: boolean;
}

/** Sign-up form of a teacher account. */
export function SignUpForm({ next, requireTeacherCode }: SignUpFormProps) {
  const [state, action, pending] = useActionState(signUpAction, INITIAL_STATE);
  const describedBy = state.error ? "sign-up-error" : undefined;

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field
        label="Nom affiché"
        htmlFor="displayName"
        hint="Visible des autres professeurs sur les cours que tu partages dans la bibliothèque."
      >
        <Input
          id="displayName"
          name="displayName"
          required
          autoComplete="name"
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          placeholder="Ex. Mme Martin"
          defaultValue={state.displayName}
          aria-describedby={describedBy}
        />
      </Field>
      <Field label="Adresse e-mail" htmlFor="email" hint="Jamais affichée aux autres.">
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          maxLength={MAX_EMAIL_LENGTH}
          defaultValue={state.email}
          aria-describedby={describedBy}
        />
      </Field>
      <Field
        label="Mot de passe"
        htmlFor="password"
        hint={`${MIN_PASSWORD_LENGTH} caractères au moins.`}
      >
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          maxLength={MAX_PASSWORD_LENGTH}
          aria-describedby={describedBy}
        />
      </Field>
      {requireTeacherCode ? (
        <Field
          label="Code professeur"
          htmlFor="teacherCode"
          hint="Demandé pour créer un compte sur ce site."
        >
          <Input
            id="teacherCode"
            name="teacherCode"
            type="password"
            required
            autoComplete="off"
            aria-describedby={describedBy}
          />
        </Field>
      ) : null}
      {state.error ? (
        <p id="sign-up-error" role="alert" className="text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" fullWidth disabled={pending}>
        {pending ? "Création du compte…" : "Créer mon compte"}
      </Button>
    </form>
  );
}
