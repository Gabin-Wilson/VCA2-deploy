"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import type { AuthFormState } from "@/lib/accounts/action-state";
import { MAX_EMAIL_LENGTH, MAX_PASSWORD_LENGTH } from "@/lib/config/accounts";

import { signInAction } from "./actions";

const INITIAL_STATE: AuthFormState = {};

/** E-mail and password form of a teacher account. */
export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signInAction, INITIAL_STATE);
  const describedBy = state.error ? "sign-in-error" : undefined;

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Adresse e-mail" htmlFor="email">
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
      <Field label="Mot de passe" htmlFor="password">
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          maxLength={MAX_PASSWORD_LENGTH}
          aria-describedby={describedBy}
        />
      </Field>
      {state.error ? (
        <p id="sign-in-error" role="alert" className="text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" fullWidth disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </Button>
    </form>
  );
}
