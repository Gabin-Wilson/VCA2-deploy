import { describe, expect, it } from "vitest";

import { ADMIN_COURSE_ID_HEADER, ADMIN_TOKEN_HEADER } from "@/lib/config/generation";

import { adminAccessHeaders, adminTokenFromInput } from "./admin-access";

describe("adminAccessHeaders", () => {
  it("sends the token or the course id, never both", () => {
    expect(adminAccessHeaders({ kind: "token", token: "abc" })).toEqual({
      [ADMIN_TOKEN_HEADER]: "abc",
    });
    expect(adminAccessHeaders({ kind: "owner", courseId: "id-1" })).toEqual({
      [ADMIN_COURSE_ID_HEADER]: "id-1",
    });
  });
});

describe("adminTokenFromInput", () => {
  it("reads the token from a full admin link", () => {
    expect(adminTokenFromInput(" https://vca2.example/admin/Ab_c-9?x=1 ")).toBe("Ab_c-9");
    expect(adminTokenFromInput("http://localhost:3000/admin/Ab_c-9#top")).toBe("Ab_c-9");
  });

  it("keeps a bare token", () => {
    expect(adminTokenFromInput("  Ab_c-9  ")).toBe("Ab_c-9");
  });

  it("returns an empty token for a malformed escape", () => {
    expect(adminTokenFromInput("https://x/admin/%E0%A4%A")).toBe("");
  });
});
