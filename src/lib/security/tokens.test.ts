import { describe, expect, it } from "vitest";

import { SECRET_TOKEN_BYTES, SHARE_CODE_ALPHABET, SHARE_CODE_LENGTH } from "@/lib/config/access";

import {
  generateSecretToken,
  generateShareCode,
  hashToken,
  normalizeShareCode,
  secretsMatch,
} from "./tokens";

describe("generateSecretToken", () => {
  it("returns a base64url string encoding the configured number of bytes", () => {
    const token = generateSecretToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(Buffer.from(token, "base64url")).toHaveLength(SECRET_TOKEN_BYTES);
  });

  it("returns a different value each time", () => {
    expect(generateSecretToken()).not.toBe(generateSecretToken());
  });
});

describe("hashToken", () => {
  it("returns the known SHA-256 hex digest", () => {
    expect(hashToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("is deterministic and input-sensitive", () => {
    expect(hashToken("a")).toBe(hashToken("a"));
    expect(hashToken("a")).not.toBe(hashToken("b"));
  });
});

describe("generateShareCode", () => {
  it("uses the configured length and alphabet only", () => {
    for (let i = 0; i < 200; i += 1) {
      const code = generateShareCode();
      expect(code).toHaveLength(SHARE_CODE_LENGTH);
      for (const char of code) {
        expect(SHARE_CODE_ALPHABET).toContain(char);
      }
    }
  });

  it("returns different codes", () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateShareCode()));
    expect(codes.size).toBeGreaterThan(1);
  });
});

describe("normalizeShareCode", () => {
  it("trims and uppercases", () => {
    expect(normalizeShareCode("  ab3d9xkm \n")).toBe("AB3D9XKM");
  });
});

describe("secretsMatch", () => {
  it("accepts the same secret only", () => {
    expect(secretsMatch("open-sesame", "open-sesame")).toBe(true);
    expect(secretsMatch("open-sesame", "open-sesamE")).toBe(false);
    expect(secretsMatch("open", "open-sesame")).toBe(false);
    expect(secretsMatch("", "open-sesame")).toBe(false);
  });
});
