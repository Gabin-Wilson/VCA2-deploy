import { APIConnectionTimeoutError, APIError, AuthenticationError, RateLimitError } from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { ResponseCreateParamsNonStreaming } from "openai/resources/responses/responses";

import type { ModelInputPart } from "./documents";
import { GenerationError } from "./errors";
import { buildSystemPrompt, buildUserInstructions } from "./prompt";
import {
  modelOutputEnvelopeSchema,
  modelOutputSchema,
  validateGeneratedQuestions,
  type ValidatedQuestions,
} from "./schema";

/** Fields of a Responses API result that generation reads. */
export interface ModelResponse {
  status?: string;
  output_text: string;
  output?: ReadonlyArray<{ type: string; content?: ReadonlyArray<{ type: string }> }>;
}

/**
 * The part of the OpenAI client used by generation. The real `OpenAI`
 * instance satisfies it; tests pass a fake so no paid call is made.
 */
export interface ResponsesClient {
  responses: {
    create(body: ResponseCreateParamsNonStreaming): PromiseLike<ModelResponse>;
  };
}

/** Arguments of `generateQuestions`. */
export interface GenerateQuestionsOptions {
  client: ResponsesClient;
  /** Model id, from `OPENAI_MODEL`. */
  model: string;
  /** Content parts built by `prepareModelInput`. */
  inputs: readonly ModelInputPart[];
  /** Questions requested. */
  count: number;
}

/** Name of the structured output format, visible to the model. */
const OUTPUT_FORMAT_NAME = "qcm";

/** Maps an OpenAI SDK error to a message the teacher can act on. */
function toGenerationError(error: unknown): GenerationError {
  if (error instanceof GenerationError) return error;
  if (error instanceof AuthenticationError) {
    return new GenerationError(
      "La clé OpenAI du serveur est refusée. Prévenir l'administrateur.",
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
  if (error instanceof APIError && error.status === 400) {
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
 * Asks the model for `count` multiple-choice questions with a structured
 * output, then keeps only the valid ones (`validateGeneratedQuestions`).
 *
 * @returns The valid questions and how many items were dropped.
 * @throws {GenerationError} When the call fails, the answer is truncated,
 *   refused or unreadable, or no valid question remains. Never throws an
 *   SDK error directly.
 */
export async function generateQuestions({
  client,
  model,
  inputs,
  count,
}: GenerateQuestionsOptions): Promise<ValidatedQuestions> {
  let response: ModelResponse;
  try {
    response = await client.responses.create({
      model,
      instructions: buildSystemPrompt(),
      input: [
        {
          role: "user",
          content: [...inputs, { type: "input_text", text: buildUserInstructions(count) }],
        },
      ],
      text: { format: zodTextFormat(modelOutputSchema, OUTPUT_FORMAT_NAME) },
      // Course documents are personal data of the teacher: do not keep them.
      store: false,
    });
  } catch (error) {
    throw toGenerationError(error);
  }

  if (response.status === "incomplete") {
    throw new GenerationError(
      "La réponse du modèle a été interrompue. Réessayer avec moins de questions ou de documents.",
      502,
    );
  }
  const refused = response.output?.some((item) =>
    item.content?.some((part) => part.type === "refusal"),
  );
  if (refused) {
    throw new GenerationError(
      "Le modèle a refusé de générer des questions à partir de ces documents.",
      422,
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(response.output_text);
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

  const result = validateGeneratedQuestions(envelope.data.questions, count);
  if (result.questions.length === 0) {
    throw new GenerationError(
      "Aucune question valide n'a pu être générée. Vérifier que les documents contiennent du contenu de cours, puis réessayer.",
      422,
    );
  }
  return result;
}
