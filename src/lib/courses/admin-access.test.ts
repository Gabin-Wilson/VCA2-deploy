import { describe, expect, it } from "vitest";

import { ADMIN_COURSE_ID_HEADER, ADMIN_TOKEN_HEADER } from "@/lib/config/generation";

import { adminAccessHeaders } from "./admin-access";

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
