import { describe, expect, it } from "vitest";

import { ConfigError, claudeEnvSchema, parseEnv, publicEnvSchema, serverEnvSchema } from "./env";

const validServerEnv = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publishable",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  SUPABASE_SECRET_KEY: "secret",
};

describe("parseEnv", () => {
  it("accepts a complete server environment without Claude settings", () => {
    const env = parseEnv(serverEnvSchema, validServerEnv);
    expect(env.SUPABASE_SECRET_KEY).toBe("secret");
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
  });

  it("reads the optional teacher access code, empty meaning unset", () => {
    expect(parseEnv(serverEnvSchema, validServerEnv).TEACHER_ACCESS_CODE).toBeUndefined();
    expect(
      parseEnv(serverEnvSchema, { ...validServerEnv, TEACHER_ACCESS_CODE: "" }).TEACHER_ACCESS_CODE,
    ).toBeUndefined();
    expect(
      parseEnv(serverEnvSchema, { ...validServerEnv, TEACHER_ACCESS_CODE: "prof-2026" })
        .TEACHER_ACCESS_CODE,
    ).toBe("prof-2026");
  });

  it("treats empty values as missing", () => {
    const env = parseEnv(serverEnvSchema, { ...validServerEnv, ANTHROPIC_API_KEY: "" });
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
  });

  it("names every missing or invalid variable without leaking values", () => {
    const source = { ...validServerEnv, NEXT_PUBLIC_APP_URL: "not-a-url", SUPABASE_SECRET_KEY: "" };
    try {
      parseEnv(serverEnvSchema, source);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      const configError = error as ConfigError;
      expect(configError.variables.sort()).toEqual(["NEXT_PUBLIC_APP_URL", "SUPABASE_SECRET_KEY"]);
      expect(configError.message).not.toContain("not-a-url");
    }
  });

  it("ignores unrelated variables", () => {
    const env = parseEnv(publicEnvSchema, { ...validServerEnv, PATH: "/usr/bin" });
    expect(env).not.toHaveProperty("PATH");
    expect(env).not.toHaveProperty("SUPABASE_SECRET_KEY");
  });

  it("requires both Claude settings for generation", () => {
    expect(() => parseEnv(claudeEnvSchema, { ANTHROPIC_API_KEY: "key" })).toThrow(ConfigError);
    expect(
      parseEnv(claudeEnvSchema, { ANTHROPIC_API_KEY: "key", ANTHROPIC_MODEL: "model" }),
    ).toEqual({
      ANTHROPIC_API_KEY: "key",
      ANTHROPIC_MODEL: "model",
    });
  });
});
