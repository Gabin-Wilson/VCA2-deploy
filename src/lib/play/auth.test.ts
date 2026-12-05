import { describe, expect, it } from "vitest";

import { generateSecretToken, hashToken } from "@/lib/security/tokens";

import { isPlayerTokenValid } from "./auth";

describe("isPlayerTokenValid", () => {
  it("accepts the token whose hash is stored", () => {
    const token = generateSecretToken();
    expect(isPlayerTokenValid(token, hashToken(token))).toBe(true);
  });

  it("rejects another token or a malformed stored hash", () => {
    const token = generateSecretToken();
    expect(isPlayerTokenValid(generateSecretToken(), hashToken(token))).toBe(false);
    expect(isPlayerTokenValid(token, "short")).toBe(false);
    expect(isPlayerTokenValid("", hashToken(token))).toBe(false);
  });
});
