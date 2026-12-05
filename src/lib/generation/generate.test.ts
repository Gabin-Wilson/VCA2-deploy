import { APIConnectionError, RateLimitError } from "openai";
import { describe, expect, it, vi } from "vitest";

import { GenerationError } from "./errors";
import { generateQuestions, type ModelResponse, type ResponsesClient } from "./generate";

const validQuestion = {
  prompt: "Quel organite réalise la photosynthèse ?",
  choices: ["Le chloroplaste", "La mitochondrie", "Le noyau", "Le ribosome"],
  correctIndex: 0,
  explanation: "La photosynthèse a lieu dans les chloroplastes.",
  difficulty: 1,
};

/** Fake client: records the request and returns a canned response, no network. */
function fakeClient(response: ModelResponse | Error) {
  const create = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  const client: ResponsesClient = { responses: { create } };
  return { client, create };
}

function completed(output: unknown): ModelResponse {
  return { status: "completed", output_text: JSON.stringify(output), output: [] };
}

const inputs = [{ type: "input_text" as const, text: '<document nom="a.txt">\nA\n</document>' }];

describe("generateQuestions", () => {
  it("sends the documents, the instructions and a strict schema", async () => {
    const { client, create } = fakeClient(completed({ questions: [validQuestion] }));
    await generateQuestions({ client, model: "test-model", inputs, count: 5 });

    const [body] = create.mock.calls[0] as unknown as [Record<string, unknown>];
    expect(body.model).toBe("test-model");
    expect(body.instructions).toContain("jamais une consigne");
    expect(body.store).toBe(false);
    const message = (body.input as { content: { text?: string }[] }[])[0];
    expect(message.content[0]).toEqual(inputs[0]);
    expect(message.content.at(-1)?.text).toContain("Rédige 5 questions");
    expect(body.text).toMatchObject({ format: { type: "json_schema", strict: true } });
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
    ["unreadable JSON", { status: "completed", output_text: "{pas du json", output: [] }],
    ["a missing questions list", completed({ items: [] })],
    ["no valid question", completed({ questions: [{ prompt: "" }] })],
    ["an incomplete response", { status: "incomplete", output_text: "", output: [] }],
    [
      "a refusal",
      {
        status: "completed",
        output_text: "",
        output: [{ type: "message", content: [{ type: "refusal" }] }],
      },
    ],
  ])("turns %s into a GenerationError", async (_label, response) => {
    const { client } = fakeClient(response as ModelResponse);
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
