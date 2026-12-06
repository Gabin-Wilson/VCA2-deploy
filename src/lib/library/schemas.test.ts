import { describe, expect, it } from "vitest";

import { MAX_LIBRARY_SEARCH_LENGTH } from "@/lib/config/library";

import {
  escapeLikePattern,
  levelLabel,
  libraryFiltersSchema,
  libraryHref,
  listingSettingsSchema,
  subjectLabel,
} from "./schemas";

describe("libraryFiltersSchema", () => {
  it("uses the defaults when nothing is given", () => {
    expect(libraryFiltersSchema.parse({})).toEqual({
      q: "",
      matiere: undefined,
      niveau: undefined,
      tri: "popular",
      page: 1,
      favoris: false,
    });
  });

  it("reads valid filters and keeps the first of repeated values", () => {
    expect(
      libraryFiltersSchema.parse({
        q: ["  volcans ", "x"],
        matiere: "svt",
        niveau: "college",
        tri: "recent",
        page: "3",
      }),
    ).toEqual({
      q: "volcans",
      matiere: "svt",
      niveau: "college",
      tri: "recent",
      page: 3,
      favoris: false,
    });
  });

  it("falls back on invalid values instead of failing", () => {
    expect(
      libraryFiltersSchema.parse({
        q: "a".repeat(MAX_LIBRARY_SEARCH_LENGTH + 50),
        matiere: "astrologie",
        niveau: "",
        tri: "random",
        page: "-2",
      }),
    ).toEqual({
      q: "a".repeat(MAX_LIBRARY_SEARCH_LENGTH),
      matiere: undefined,
      niveau: undefined,
      tri: "popular",
      page: 1,
      favoris: false,
    });
  });

  it("reads the favorites filter", () => {
    expect(libraryFiltersSchema.parse({ favoris: "1" }).favoris).toBe(true);
    expect(libraryFiltersSchema.parse({}).favoris).toBe(false);
    expect(libraryFiltersSchema.parse({ favoris: "0" }).favoris).toBe(false);
  });
});

describe("listingSettingsSchema", () => {
  const base = { description: "  Révisions  ", allowRemix: true };

  it("accepts a private course without subject or level", () => {
    expect(
      listingSettingsSchema.parse({ ...base, visibility: "private", subject: "", level: "" }),
    ).toEqual({
      visibility: "private",
      subject: undefined,
      level: undefined,
      description: "Révisions",
      allowRemix: true,
    });
  });

  it("requires a subject and a level for a public course", () => {
    const result = listingSettingsSchema.safeParse({
      ...base,
      visibility: "public",
      subject: "",
      level: "",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(["subject", "level"]);
  });

  it("refuses unknown subjects", () => {
    expect(
      listingSettingsSchema.safeParse({
        ...base,
        visibility: "public",
        subject: "astrologie",
        level: "lycee",
      }).success,
    ).toBe(false);
  });
});

describe("escapeLikePattern", () => {
  it("escapes wildcards and the escape character", () => {
    expect(escapeLikePattern("100%_a\\b")).toBe("100\\%\\_a\\\\b");
  });
});

describe("labels", () => {
  it("returns the French label, or the key when unknown", () => {
    expect(subjectLabel("svt")).toBe("SVT");
    expect(levelLabel("lycee")).toBe("Lycée");
    expect(subjectLabel("retired-key")).toBe("retired-key");
  });
});

describe("libraryHref", () => {
  it("leaves out default values", () => {
    expect(libraryHref("/bibliotheque", libraryFiltersSchema.parse({}))).toBe("/bibliotheque");
  });

  it("keeps the favorites filter", () => {
    expect(libraryHref("/bibliotheque", libraryFiltersSchema.parse({ favoris: "1" }))).toBe(
      "/bibliotheque?favoris=1",
    );
  });

  it("keeps the filters and the page", () => {
    const filters = libraryFiltersSchema.parse({ q: "a&b", matiere: "svt", tri: "recent" });
    expect(libraryHref("/bibliotheque", { ...filters, page: 2 })).toBe(
      "/bibliotheque?q=a%26b&matiere=svt&tri=recent&page=2",
    );
  });
});
