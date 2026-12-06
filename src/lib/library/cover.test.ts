import { describe, expect, it } from "vitest";

import { MAX_COVER_SIZE_BYTES } from "@/lib/config/storage";

import { coverPublicUrl, coverUploadRequestSchema, isCoverPathOf } from "./cover";

const COURSE = "1b885f41-f7bb-4741-8e42-18afa9ffc89f";
const UUID = "3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f";

describe("isCoverPathOf", () => {
  it("accepts a cover of the course folder", () => {
    expect(isCoverPathOf(COURSE, `${COURSE}/${UUID}.png`)).toBe(true);
    expect(isCoverPathOf(COURSE, `${COURSE}/${UUID}.webp`)).toBe(true);
  });

  it("refuses another folder, a nested path or another extension", () => {
    expect(isCoverPathOf(COURSE, `other/${UUID}.png`)).toBe(false);
    expect(isCoverPathOf(COURSE, `${COURSE}/x/${UUID}.png`)).toBe(false);
    expect(isCoverPathOf(COURSE, `${COURSE}/${UUID}.svg`)).toBe(false);
    expect(isCoverPathOf(COURSE, `${COURSE}/../${UUID}.png`)).toBe(false);
  });
});

describe("coverPublicUrl", () => {
  it("builds the public object URL", () => {
    expect(coverPublicUrl("https://x.supabase.co/", `${COURSE}/${UUID}.png`)).toBe(
      `https://x.supabase.co/storage/v1/object/public/course-covers/${COURSE}/${UUID}.png`,
    );
  });

  it("gives null without a cover", () => {
    expect(coverPublicUrl("https://x.supabase.co", null)).toBeNull();
    expect(coverPublicUrl("https://x.supabase.co", undefined)).toBeNull();
  });
});

describe("coverUploadRequestSchema", () => {
  it("accepts a small PNG and refuses other types or a heavy file", () => {
    expect(coverUploadRequestSchema.safeParse({ mimeType: "image/png", size: 1000 }).success).toBe(
      true,
    );
    expect(
      coverUploadRequestSchema.safeParse({ mimeType: "image/svg+xml", size: 10 }).success,
    ).toBe(false);
    expect(
      coverUploadRequestSchema.safeParse({ mimeType: "image/jpeg", size: MAX_COVER_SIZE_BYTES + 1 })
        .success,
    ).toBe(false);
  });
});
