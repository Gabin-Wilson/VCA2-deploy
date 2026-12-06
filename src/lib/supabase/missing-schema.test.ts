import { describe, expect, it } from "vitest";

import {
  isMissingColumnError,
  isMissingFunctionError,
  isMissingNamedColumnError,
  isMissingTableError,
} from "./missing-schema";

describe("missing schema detection", () => {
  it("recognises a missing function", () => {
    expect(isMissingFunctionError({ code: "PGRST202" })).toBe(true);
    expect(isMissingFunctionError({ code: "42703" })).toBe(false);
  });

  it("recognises a missing table from PostgREST or Postgres", () => {
    expect(isMissingTableError({ code: "PGRST205" })).toBe(true);
    expect(isMissingTableError({ code: "42P01" })).toBe(true);
    expect(isMissingTableError({ code: "23505" })).toBe(false);
  });

  it("recognises a missing column", () => {
    expect(isMissingColumnError({ code: "42703" })).toBe(true);
    expect(isMissingColumnError({ code: "PGRST202" })).toBe(false);
  });

  it("recognises a missing column by name only", () => {
    const error = { code: "42703", message: "column accounts.can_create_courses does not exist" };
    expect(isMissingNamedColumnError(error, "can_create_courses")).toBe(true);
    expect(isMissingNamedColumnError(error, "other_column")).toBe(false);
    expect(isMissingNamedColumnError({ code: "42703" }, "can_create_courses")).toBe(false);
    expect(
      isMissingNamedColumnError(
        { code: "PGRST202", message: "can_create_courses" },
        "can_create_courses",
      ),
    ).toBe(false);
  });

  it("ignores absent errors", () => {
    expect(isMissingColumnError(null)).toBe(false);
    expect(isMissingTableError(undefined)).toBe(false);
    expect(isMissingFunctionError({})).toBe(false);
  });
});
