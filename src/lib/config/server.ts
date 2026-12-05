import "server-only";

import { openAIEnvSchema, parseEnv, serverEnvSchema, type OpenAIEnv, type ServerEnv } from "./env";

let cachedServer: ServerEnv | undefined;
let cachedOpenAI: OpenAIEnv | undefined;

/**
 * Returns the full server configuration, secrets included, validated on
 * first call. Importing this module from browser code fails the build.
 *
 * @throws {ConfigError} If a required variable is missing or invalid.
 */
export function getServerConfig(): ServerEnv {
  cachedServer ??= parseEnv(serverEnvSchema, process.env);
  return cachedServer;
}

/**
 * Returns the OpenAI key and model. Called by question generation only, so
 * the rest of the app runs without an OpenAI key.
 *
 * @throws {ConfigError} If `OPENAI_API_KEY` or `OPENAI_MODEL` is missing.
 */
export function getOpenAIConfig(): OpenAIEnv {
  cachedOpenAI ??= parseEnv(openAIEnvSchema, process.env);
  return cachedOpenAI;
}
