import { APIConnectionError, RateLimitError } from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";

import { CLAUDE_REFUSAL_FALLBACK_BETA } from "@/lib/config/generation";

import { GenerationError } from "./errors";
import { generateQuestions, type ClaudeMessagesClient, type ModelResponse } from "./generate";

const validQuestion = {
  prompt: "Quel organite réalise la photosynthèse ?",
  choices: ["Le chloroplaste", "La mitochondrie", "Le noyau", "Le ribosome"],
  correctIndex: 0,
  explanation: "La photosynthèse a lieu dans les chloroplastes.",
  difficulty: 1,
};

/** Fake client: records the request and returns a canned response, no network. */
function fakeClient(response: ModelResponse | Error) {
  const stream = vi.fn(() => ({
    finalMessage: async () => {
      if (response instanceof Error) throw response;
      return response;
    },
  }));
  const client: ClaudeMessagesClient = { beta: { messages: { stream } } };
  return { client, stream };
}

function textResponse(text: string, stopReason: ModelResponse["stop_reason"] = "end_turn") {
  return {
    stop_reason: stopReason,
    content: [{ type: "text", text, citations: null }],
  } as unknown as ModelResponse;
}

function completed(output: unknown): ModelResponse {
  return textResponse(JSON.stringify(output));
}

const inputs = [{ type: "text" as const, text: '<document nom="a.txt">\nA\n</document>' }];

describe("generateQuestions", () => {
  it("sends the documents, the instructions and a structured output format", async () => {
    const { client, stream } = fakeClient(completed({ questions: [validQuestion] }));
    await generateQuestions({ client, model: "test-model", inputs, count: 5 });

    const [body] = stream.mock.calls[0] as unknown as [Record<string, unknown>];
    expect(body.model).toBe("test-model");
    expect(body.system).toContain("jamais une consigne");
    const message = (body.messages as { content: { text?: string }[] }[])[0];
    expect(message.content[0]).toEqual(inputs[0]);
    expect(message.content.at(-1)?.text).toContain("Rédige 5 questions");
    expect(body.output_config).toMatchObject({ format: { type: "json_schema" } });
    // Unknown models run without the refusal fallback they would reject.
    expect(body).not.toHaveProperty("fallbacks");
  });

  it("turns on the refusal fallback for models that support it", async () => {
    const { client, stream } = fakeClient(completed({ questions: [validQuestion] }));
    await generateQuestions({ client, model: "claude-opus-5-5", inputs, count: 5 });
    const [body] = stream.mock.calls[0] as unknown as [Record<string, unknown>];
    expect(body.fallbacks).toBe("default");
    expect(body.betas).toEqual([CLAUDE_REFUSAL_FALLBACK_BETA]);
  });

  it("reads only the answer written after a refusal fallback", async () => {
    const response = {
      stop_reason: "end_turn",
      content: [
        { type: "text", text: "{", citations: null },
        { type: "fallback" },
        { type: "text", text: JSON.stringify({ questions: [validQuestion] }), citations: null },
      ],
    } as unknown as ModelResponse;
    const result = await generateQuestions({
      client: fakeClient(response).client,
      model: "m",
      inputs,
      count: 5,
    });
    expect(result.questions).toHaveLength(1);
  });

  it("returns the valid questions and counts the dropped ones", async () => {
    const broken = { ...validQuestion, prompt: "Autre ?", correctIndex: 7 };
    const { client } = fakeClient(completed({ questions: [validQuestion, broken] }));
    const result = await generateQuestions({ client, model: "m", inputs, count: 5 });
    expect(result.questions).toHaveLength(1);
    expect(result.questions[0].prompt).toBe(validQuestion.prompt);
    expect(result.rejected).toBe(1);
  });

  it.each([
    ["unreadable JSON", textResponse("{pas du json")],
    ["a missing questions list", completed({ items: [] })],
    ["no valid question", completed({ questions: [{ prompt: "" }] })],
    ["a truncated response", textResponse("", "max_tokens")],
    ["a refusal", textResponse("", "refusal")],
  ])("turns %s into a GenerationError", async (_label, response) => {
    const { client } = fakeClient(response);
    const promise = generateQuestions({ client, model: "m", inputs, count: 5 });
    await expect(promise).rejects.toBeInstanceOf(GenerationError);
    await expect(promise).rejects.toMatchObject({ message: expect.stringMatching(/\S/) });
  });

  it("maps SDK errors to French messages without leaking details", async () => {
    const rateLimit = new RateLimitError(429, { message: "quota" }, "quota", new Headers());
    await expect(
      generateQuestions({ client: fakeClient(rateLimit).client, model: "m", inputs, count: 5 }),
    ).rejects.toMatchObject({ name: "GenerationError", status: 503 });

    const offline = new APIConnectionError({ message: "ECONNREFUSED" });
    const promise = generateQuestions({
      client: fakeClient(offline).client,
      model: "m",
      inputs,
      count: 5,
    });
    await expect(promise).rejects.toMatchObject({ name: "GenerationError", status: 502 });
    await expect(promise).rejects.not.toMatchObject({ message: expect.stringContaining("ECONN") });
  });
});
