import { describe, expect, it } from "vitest";

import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/config/accounts";

import { safeNextPath, signInSchema, signUpSchema } from "./schemas";

describe("signUpSchema", () => {
  const valid = { displayName: "  Mme Martin ", email: " Prof@Ecole.FR ", password: "x".repeat(8) };

  it("trims the name and normalises the e-mail", () => {
    expect(signUpSchema.parse(valid)).toEqual({
      displayName: "Mme Martin",
      email: "prof@ecole.fr",
      password: valid.password,
    });
  });

  it("refuses an invalid e-mail, an empty name and a bad password length", () => {
    expect(signUpSchema.safeParse({ ...valid, email: "pas-un-email" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...valid, displayName: "   " }).success).toBe(false);
    expect(
      signUpSchema.safeParse({ ...valid, password: "x".repeat(MIN_PASSWORD_LENGTH - 1) }).success,
    ).toBe(false);
    expect(
      signUpSchema.safeParse({ ...valid, password: "x".repeat(MAX_PASSWORD_LENGTH + 1) }).success,
    ).toBe(false);
  });
});

describe("signInSchema", () => {
  it("accepts any non-empty password", () => {
    expect(signInSchema.safeParse({ email: "a@b.fr", password: "1" }).success).toBe(true);
    expect(signInSchema.safeParse({ email: "a@b.fr", password: "" }).success).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("keeps a path of this site", () => {
    expect(safeNextPath("/bibliotheque?q=a", "/mes-cours")).toBe("/bibliotheque?q=a");
  });

  it("falls back for other sites and non-strings", () => {
    expect(safeNextPath("https://evil.example", "/mes-cours")).toBe("/mes-cours");
    expect(safeNextPath("//evil.example", "/mes-cours")).toBe("/mes-cours");
    expect(safeNextPath("/\\evil.example", "/mes-cours")).toBe("/mes-cours");
    expect(safeNextPath(null, "/mes-cours")).toBe("/mes-cours");
  });
});
