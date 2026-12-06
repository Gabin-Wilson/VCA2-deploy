import { z } from "zod";

/**
 * Environment variable schemas and parsing, shared by the server and browser
 * config modules. This file has no side effects and reads no environment by
 * itself, so it can be unit tested.
 */

/** Treats an empty value (`KEY=` in `.env`) as missing. */
const emptyAsUndefined = (value: unknown) => (value === "" ? undefined : value);

const requiredString = z.preprocess(emptyAsUndefined, z.string().min(1));
const requiredUrl = z.preprocess(emptyAsUndefined, z.url());
const optionalString = z.preprocess(emptyAsUndefined, z.string().min(1).optional());

/** Variables safe to expose to the browser (`NEXT_PUBLIC_` prefix). */
export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: requiredUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: requiredString,
  NEXT_PUBLIC_APP_URL: requiredUrl,
});

/**
 * Variables read on the server. The Claude API ones are optional at startup
 * because only the teammate working on generation holds the key; the
 * generation code requires them through `getClaudeConfig`.
 * `TEACHER_ACCESS_CODE` is optional: when set, the code unlocks course creation
 * and duplication for the account that types it. Production should set it:
 * unset, every account can create courses (local development).
 */
export const serverEnvSchema = publicEnvSchema.extend({
  SUPABASE_SECRET_KEY: requiredString,
  ANTHROPIC_API_KEY: optionalString,
  ANTHROPIC_MODEL: optionalString,
  TEACHER_ACCESS_CODE: optionalString,
});

/** Claude API settings, required when generating questions. */
export const claudeEnvSchema = z.object({
  ANTHROPIC_API_KEY: requiredString,
  ANTHROPIC_MODEL: requiredString,
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClaudeEnv = z.infer<typeof claudeEnvSchema>;

/**
 * Raised when environment variables are missing or invalid. The message
 * names the variables only, never their values, so it is safe to log.
 */
export class ConfigError extends Error {
  constructor(public readonly variables: string[]) {
    super(
      `Configuration invalide : ${variables.join(", ")}. ` +
        "Vérifier .env (modèle : .env.example).",
    );
    this.name = "ConfigError";
  }
}

/**
 * Validates `source` against `schema`.
 *
 * @param schema - One of the schemas exported by this module.
 * @param source - Raw values, usually `process.env`.
 * @returns The parsed values, typed by the schema.
 * @throws {ConfigError} Listing every missing or invalid variable.
 */
export function parseEnv<T extends z.ZodType>(
  schema: T,
  source: Record<string, string | undefined>,
): z.infer<T> {
  const result = schema.safeParse(source);
  if (!result.success) {
    const variables = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
    throw new ConfigError(variables);
  }
  return result.data;
}
