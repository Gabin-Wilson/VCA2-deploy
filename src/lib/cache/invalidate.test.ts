import { beforeEach, describe, expect, it, vi } from "vitest";

import { courseCacheTag, LIBRARY_CACHE_TAG, shareCodeCacheTag } from "@/lib/config/cache";

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag }));

/**
 * A Supabase client whose every query chain resolves to the given result:
 * the writes below only need their call to succeed.
 */
function fakeClient(result: { data: unknown; error: null; count?: number }) {
  const chain: object = new Proxy(() => {}, {
    get: (_target, key) =>
      key === "then" ? (resolve: (value: unknown) => void) => resolve(result) : () => chain,
    apply: () => chain,
  });
  return chain;
}

let client = fakeClient({ data: [{ id: "q" }], error: null });
vi.mock("@/lib/supabase/server", () => ({ getSupabaseAdmin: () => client }));

const COURSE = "11111111-1111-4111-8111-111111111111";

const QUESTION = {
  prompt: "2 + 2 ?",
  choices: ["4", "5"],
  correctIndex: 0,
  explanation: "",
  difficulty: 1 as const,
  lessonId: null,
  choiceExplanations: ["", ""],
};
const LESSON = { title: "T", summary: "S", keyPoints: [], example: "", pitfall: "" };

function invalidatedTags(): string[] {
  return revalidateTag.mock.calls.map(([tag, profile]) => {
    // Dropped at once, never served stale to the teacher who just saved.
    expect(profile).toEqual({ expire: 0 });
    return tag as string;
  });
}

describe("course writes invalidate the cached public data", () => {
  beforeEach(() => {
    revalidateTag.mockClear();
    client = fakeClient({ data: [{ id: "q", position: 0 }], error: null, count: 1 });
  });

  it.each([
    ["addQuestion", (m: typeof import("@/lib/courses/teacher")) => m.addQuestion(COURSE, QUESTION)],
    [
      "updateQuestion",
      (m: typeof import("@/lib/courses/teacher")) => m.updateQuestion(COURSE, "q", QUESTION),
    ],
    [
      "deleteQuestion",
      (m: typeof import("@/lib/courses/teacher")) => m.deleteQuestion(COURSE, "q"),
    ],
    [
      "setCourseStatus",
      (m: typeof import("@/lib/courses/teacher")) => m.setCourseStatus(COURSE, "published"),
    ],
    [
      "setDisabledGames",
      (m: typeof import("@/lib/courses/teacher")) => m.setDisabledGames(COURSE, []),
    ],
    [
      "setGameSpeed",
      (m: typeof import("@/lib/courses/teacher")) => m.setGameSpeed(COURSE, "normal"),
    ],
  ])("%s", async (_name, write) => {
    await write(await import("@/lib/courses/teacher"));
    expect(invalidatedTags()).toEqual([courseCacheTag(COURSE), LIBRARY_CACHE_TAG]);
  });

  it.each([
    ["addLesson", (m: typeof import("@/lib/lessons/service")) => m.addLesson(COURSE, LESSON)],
    [
      "updateLesson",
      (m: typeof import("@/lib/lessons/service")) => m.updateLesson(COURSE, "l", LESSON),
    ],
    ["deleteLesson", (m: typeof import("@/lib/lessons/service")) => m.deleteLesson(COURSE, "l")],
    [
      "updateCourseOverview",
      (m: typeof import("@/lib/lessons/service")) => m.updateCourseOverview(COURSE, "Synthèse"),
    ],
  ])("%s", async (_name, write) => {
    await write(await import("@/lib/lessons/service"));
    expect(invalidatedTags()).toEqual([courseCacheTag(COURSE), LIBRARY_CACHE_TAG]);
  });

  it("invalidates the share code of a new course, which may be cached as unknown", async () => {
    client = fakeClient({ data: { id: COURSE, share_code: "ABCD2345" }, error: null });
    const { createCourse } = await import("@/lib/courses/teacher");
    await createCourse("Cours", "owner");
    expect(invalidatedTags()).toEqual([shareCodeCacheTag("ABCD2345"), LIBRARY_CACHE_TAG]);
  });

  it("invalidates nothing when a write fails", async () => {
    client = fakeClient({ data: null, error: { message: "boom" } } as never);
    const { deleteQuestion } = await import("@/lib/courses/teacher");
    await expect(deleteQuestion(COURSE, "q")).rejects.toThrow("boom");
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
