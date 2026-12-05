import "server-only";

import OpenAI from "openai";

import { getOpenAIConfig } from "@/lib/config/server";
import { OPENAI_MAX_RETRIES, OPENAI_TIMEOUT_MS } from "@/lib/config/generation";

/** An OpenAI client and the model to call with it. */
export interface OpenAIGenerationClient {
  client: OpenAI;
  model: string;
}

/**
 * Builds the OpenAI client from the server environment. Server only: the key
 * never leaves this module, and the `server-only` import makes any browser
 * import fail the build.
 *
 * @throws {ConfigError} If `OPENAI_API_KEY` or `OPENAI_MODEL` is missing.
 */
export function createOpenAIClient(): OpenAIGenerationClient {
  const config = getOpenAIConfig();
  return {
    client: new OpenAI({
      apiKey: config.OPENAI_API_KEY,
      timeout: OPENAI_TIMEOUT_MS,
      maxRetries: OPENAI_MAX_RETRIES,
    }),
    model: config.OPENAI_MODEL,
  };
}
