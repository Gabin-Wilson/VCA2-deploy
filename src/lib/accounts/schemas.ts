import { z } from "zod";

import {
  MAX_DISPLAY_NAME_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/lib/config/accounts";

/** E-mail address, trimmed and lowercased so lookups ignore case. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(MAX_EMAIL_LENGTH, "Adresse e-mail trop longue.")
  .pipe(z.email("Adresse e-mail invalide."));

/** Validates the sign-up form. Messages are in French: the teacher sees them. */
export const signUpSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Le nom affiché est obligatoire.")
    .max(
      MAX_DISPLAY_NAME_LENGTH,
      `Le nom affiché ne doit pas dépasser ${MAX_DISPLAY_NAME_LENGTH} caractères.`,
    ),
  email: emailSchema,
  password: z
    .string()
    .min(
      MIN_PASSWORD_LENGTH,
      `Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`,
    )
    .max(
      MAX_PASSWORD_LENGTH,
      `Le mot de passe ne doit pas dépasser ${MAX_PASSWORD_LENGTH} caractères.`,
    ),
});

/**
 * Validates the sign-in form. The password is only bounded: its rules may
 * have changed since the account was created.
 */
export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Le mot de passe est obligatoire.").max(MAX_PASSWORD_LENGTH),
});

/** A validated sign-up form. */
export type SignUpInput = z.infer<typeof signUpSchema>;
/** A validated sign-in form. */
export type SignInInput = z.infer<typeof signInSchema>;

/**
 * Returns `value` when it is a path of this site, otherwise `fallback`. Used
 * on the `suite` parameter of the sign-in page, so a crafted link cannot send
 * a teacher to another site after signing in (open redirect).
 */
export function safeNextPath(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  // "//host" and "/\host" are protocol-relative URLs in browsers.
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
