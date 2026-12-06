import { describe, expect, it } from "vitest";

import { canFavorite } from "./rules";

describe("canFavorite", () => {
  it("accepts a published course of someone else", () => {
    expect(canFavorite({ status: "published", owner_id: "other" }, "me")).toBe(true);
  });

  it("refuses the draft of someone else", () => {
    expect(canFavorite({ status: "draft", owner_id: "other" }, "me")).toBe(false);
  });

  it("accepts the draft of the account itself", () => {
    expect(canFavorite({ status: "draft", owner_id: "me" }, "me")).toBe(true);
  });

  it("refuses a draft without owner", () => {
    expect(canFavorite({ status: "draft", owner_id: null }, "me")).toBe(false);
  });
});
