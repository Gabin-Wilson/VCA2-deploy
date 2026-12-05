import { describe, expect, it } from "vitest";

import { SCRYPT_PARAMS } from "@/lib/config/accounts";

import { hashPassword, verifyPassword } from "./passwords";

describe("hashPassword", () => {
  it("stores the algorithm, its parameters, a salt and a key", async () => {
    const hash = await hashPassword("correct horse");
    const { N, r, p } = SCRYPT_PARAMS;
    expect(hash).toMatch(new RegExp(`^scrypt\\$${N}\\$${r}\\$${p}\\$[\\w-]+\\$[\\w-]+$`));
  });

  it("salts every hash", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });
});

describe("verifyPassword", () => {
  it("accepts the right password and refuses a wrong one", async () => {
    const hash = await hashPassword("correct horse");
    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("correct horsf", hash)).toBe(false);
  });

  it("matches the same accented password in another Unicode form", async () => {
    const composed = "café-été";
    const decomposed = composed.normalize("NFD");
    expect(decomposed).not.toBe(composed);
    expect(await verifyPassword(decomposed, await hashPassword(composed))).toBe(true);
  });

  it("refuses malformed or tampered hashes", async () => {
    expect(await verifyPassword("x", "")).toBe(false);
    expect(await verifyPassword("x", "bcrypt$1$2$3$a$b")).toBe(false);
    expect(await verifyPassword("x", "scrypt$abc$8$1$c2FsdA$a2V5")).toBe(false);
    expect(await verifyPassword("x", `scrypt$${2 ** 30}$8$1$c2FsdA$a2V5`)).toBe(false);
  });
});
