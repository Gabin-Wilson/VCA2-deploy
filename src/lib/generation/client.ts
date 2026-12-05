import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { getClaudeConfig } from "@/lib/config/server";
import { CLAUDE_MAX_RETRIES, CLAUDE_TIMEOUT_MS } from "@/lib/config/generation";

/** A Claude API client and the model to call with it. */
export interface ClaudeGenerationClient {
  client: Anthropic;
  model: string;
}

/**
 * Builds the Claude API client from the server environment. Server only: the
 * key never leaves this module, and the `server-only` import makes any browser
 * import fail the build.
 *
 * @throws {ConfigError} If `ANTHROPIC_API_KEY` or `ANTHROPIC_MODEL` is missing.
 */
export function createClaudeClient(): ClaudeGenerationClient {
  const config = getClaudeConfig();
  return {
    client: new Anthropic({
      // Passed explicitly so only the validated server config is used.
      apiKey: config.ANTHROPIC_API_KEY,
      timeout: CLAUDE_TIMEOUT_MS,
      maxRetries: CLAUDE_MAX_RETRIES,
    }),
    model: config.ANTHROPIC_MODEL,
  };
}
