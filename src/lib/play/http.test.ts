import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { PlayError } from "./errors";
import { handlePlayPost } from "./http";
import { joinRequestSchema } from "./schemas";

function post(body: string): Request {
  return new Request("http://localhost/api/play/test", { method: "POST", body });
}

afterEach(() => vi.restoreAllMocks());

describe("handlePlayPost", () => {
  it("answers 400 on malformed JSON", async () => {
    const response = await handlePlayPost(post("{"), z.object({}), async () => ({}));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Requête invalide" });
  });

  it("shows the nickname message but hides other validation details", async () => {
    const nick = await handlePlayPost(
      post(JSON.stringify({ shareCode: "ABCD2345", nickname: " " })),
      joinRequestSchema,
      async () => ({}),
    );
    expect(nick.status).toBe(400);
    expect(((await nick.json()) as { error: string }).error).toMatch(/pseudo/i);

    const other = await handlePlayPost(post("{}"), z.object({ id: z.number() }), async () => ({}));
    expect(await other.json()).toEqual({ error: "Requête invalide" });
  });

  it("returns the handler result with no-store caching", async () => {
    const response = await handlePlayPost(post("{}"), z.object({}), async () => ({ ok: true }));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true });
  });

  it("maps a PlayError to its status and message", async () => {
    const response = await handlePlayPost(post("{}"), z.object({}), async () => {
      throw new PlayError(409, "Question déjà répondue");
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Question déjà répondue" });
  });

  it("hides unexpected errors behind a generic 500 and logs them", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await handlePlayPost(post("{}"), z.object({}), async () => {
      throw new Error("db password leaked");
    });
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("leaked");
    expect(log).toHaveBeenCalled();
  });
});
