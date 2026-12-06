import {
  APIConnectionTimeoutError,
  AuthenticationError,
  BadRequestError,
  RateLimitError,
} from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type {
  BetaMessage,
  BetaMessageStreamParams,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";

import {
  CLAUDE_EFFORT,
  CLAUDE_MAX_TOKENS,
  CLAUDE_REFUSAL_FALLBACK_BETA,
  CLAUDE_REFUSAL_FALLBACK_MODELS,
} from "@/lib/config/generation";

import type { ModelInputPart } from "./documents";
import { GenerationError } from "./errors";
import { buildSystemPrompt, buildUserInstructions, type CourseContext } from "./prompt";
import {
  modelOutputEnvelopeSchema,
  modelOutputSchema,
  readGeneratedOverview,
  validateGeneratedLessons,
  validateGeneratedQuestions,
  type GeneratedLesson,
  type GeneratedQuestion,
} from "./schema";

/** Fields of a Claude API response that generation reads. */
export type ModelResponse = Pick<BetaMessage, "stop_reason" | "content">;

/**
 * The part of the Claude API client used by generation. The real `Anthropic`
 * instance satisfies it; tests pass a fake so no paid call is made.
 */
export interface ClaudeMessagesClient {
  beta: {
    messages: {
      stream(body: BetaMessageStreamParams): { finalMessage(): PromiseLike<ModelResponse> };
    };
  };
}

/** Arguments of `generateQuestions`. */
export interface GenerateQuestionsOptions {
  client: ClaudeMessagesClient;
  /** Model id, from `ANTHROPIC_MODEL`. */
  model: string;
  /** Content blocks built by `prepareModelInput`. */
  inputs: readonly ModelInputPart[];
  /** Questions requested. */
  count: number;
  /** Lessons and overview the course already has. */
  context: CourseContext;
}

/** What one generation produced, validated. */
export interface GenerationOutput {
  /** Valid questions; `lessonKey` names an existing (`E…`) or a new lesson, or is `null`. */
  questions: GeneratedQuestion[];
  /** Questions dropped by validation. */
  rejected: number;
  /** Valid new lessons, in the model's order. */
  lessons: GeneratedLesson[];
  /** Overview of the course; empty when the model gave none or none was asked. */
  overview: string;
}

/** Maps a Claude SDK error to a message the teacher can act on. */
function toGenerationError(error: unknown): GenerationError {
  if (error instanceof GenerationError) return error;
  if (error instanceof AuthenticationError) {
    return new GenerationError(
      "La clé de l'API Claude du serveur est refusée. Prévenir l'administrateur.",
      503,
      error,
    );
  }
  if (error instanceof RateLimitError) {
    return new GenerationError(
      "Le service de génération est saturé ou le quota est atteint. Réessayer dans quelques minutes.",
      503,
      error,
    );
  }
  if (error instanceof APIConnectionTimeoutError) {
    return new GenerationError(
      "La génération a pris trop de temps. Réessayer avec moins de questions ou de documents.",
      504,
      error,
    );
  }
  if (error instanceof BadRequestError) {
    return new GenerationError(
      "Le modèle a refusé les documents fournis (format ou taille). Essayer avec moins de documents ou des fichiers plus légers.",
      422,
      error,
    );
  }
  return new GenerationError(
    "Le service de génération IA est indisponible. Réessayer plus tard.",
    502,
    error,
  );
}

/**
 * Text of the answer. With a refusal fallback, the blocks before the last
 * `fallback` block belong to the model that declined, so only the text after
 * it is the answer.
 */
function answerText(content: ModelResponse["content"]): string {
  const lastFallback = content.findLastIndex((block) => block.type === "fallback");
  return content
    .slice(lastFallback + 1)
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("");
}

/** Builds the request body; exported for tests. */
export function buildGenerationRequest(
  model: string,
  inputs: readonly ModelInputPart[],
  count: number,
  context: CourseContext,
): BetaMessageStreamParams {
  const withFallback = CLAUDE_REFUSAL_FALLBACK_MODELS.includes(model);
  return {
    model,
    max_tokens: CLAUDE_MAX_TOKENS,
    system: buildSystemPrompt(),
    messages: [
      {
        role: "user",
        content: [...inputs, { type: "text", text: buildUserInstructions(count, context) }],
      },
    ],
    output_config: {
      effort: CLAUDE_EFFORT,
      format: betaZodOutputFormat(modelOutputSchema),
    },
    // A declined request is retried on another model in the same call, where
    // the model supports it; other models reject the parameter.
    ...(withFallback
      ? { betas: [CLAUDE_REFUSAL_FALLBACK_BETA], fallbacks: "default" as const }
      : {}),
  };
}

/**
 * Asks the model for `count` multiple-choice questions, the lessons they
 * check and the course overview, with a structured output, then keeps only
 * the valid items (`validateGeneratedQuestions`, `validateGeneratedLessons`).
 * Questions whose lesson key matches no lesson keep a `null` key.
 *
 * @returns The valid questions and lessons, the overview, and how many questions were dropped.
 * @throws {GenerationError} When the call fails, the answer is truncated,
 *   refused or unreadable, or no valid question remains. Never throws an
 *   SDK error directly.
 */
export async function generateQuestions({
  client,
  model,
  inputs,
  count,
  context,
}: GenerateQuestionsOptions): Promise<GenerationOutput> {
  let response: ModelResponse;
  try {
    // Streamed so a long generation does not hit HTTP timeouts.
    response = await client.beta.messages
      .stream(buildGenerationRequest(model, inputs, count, context))
      .finalMessage();
  } catch (error) {
    throw toGenerationError(error);
  }

  if (response.stop_reason === "max_tokens") {
    throw new GenerationError(
      "La réponse du modèle a été interrompue. Réessayer avec moins de questions ou de documents.",
      502,
    );
  }
  if (response.stop_reason === "refusal") {
    throw new GenerationError(
      "Le modèle a refusé de générer des questions à partir de ces documents.",
      422,
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(answerText(response.content));
  } catch (error) {
    throw new GenerationError("Le modèle a renvoyé une réponse illisible. Réessayer.", 502, error);
  }
  const envelope = modelOutputEnvelopeSchema.safeParse(raw);
  if (!envelope.success) {
    throw new GenerationError(
      "Le modèle a renvoyé une réponse inattendue. Réessayer.",
      502,
      envelope.error,
    );
  }

  const result = validateGeneratedQuestions(
    envelope.data.questions,
    count,
    context.existingQuestions,
  );
  if (result.questions.length === 0) {
    throw new GenerationError(
      "Aucune question valide n'a pu être générée. Vérifier que les documents contiennent du contenu de cours, puis réessayer.",
      422,
    );
  }

  const existingKeys = context.existingLessons.map((lesson) => lesson.key);
  const { lessons } = validateGeneratedLessons(envelope.data.lessons ?? [], {
    reservedKeys: existingKeys,
    reservedTitles: context.existingLessons.map((lesson) => lesson.title),
    maxCount: context.maxNewLessons,
  });
  // A question may only point to a lesson that will exist once stored.
  const knownKeys = new Set([...existingKeys, ...lessons.map((lesson) => lesson.key)]);
  const questions = result.questions.map((question) =>
    question.lessonKey !== null && knownKeys.has(question.lessonKey)
      ? question
      : { ...question, lessonKey: null },
  );

  return {
    questions,
    rejected: result.rejected,
    // A new lesson no question uses is kept: it still reads in the course menu.
    lessons,
    overview: context.needsOverview ? readGeneratedOverview(envelope.data.overview) : "",
  };
}
