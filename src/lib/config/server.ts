import "server-only";

import { claudeEnvSchema, parseEnv, serverEnvSchema, type ClaudeEnv, type ServerEnv } from "./env";

let cachedServer: ServerEnv | undefined;
let cachedClaude: ClaudeEnv | undefined;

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
 * Returns the Claude API key and model. Called by question generation only,
 * so the rest of the app runs without a Claude API key.
 *
 * @throws {ConfigError} If `ANTHROPIC_API_KEY` or `ANTHROPIC_MODEL` is missing.
 */
export function getClaudeConfig(): ClaudeEnv {
  cachedClaude ??= parseEnv(claudeEnvSchema, process.env);
  return cachedClaude;
}
