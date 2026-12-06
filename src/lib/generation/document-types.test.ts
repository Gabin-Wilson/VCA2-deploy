import { describe, expect, it } from "vitest";

import { MAX_STORED_FILE_NAME_CHARS } from "@/lib/config/generation";

import {
  DOCUMENT_ACCEPT_ATTRIBUTE,
  resolveDocumentType,
  toStorageSafeName,
} from "./document-types";

describe("resolveDocumentType", () => {
  it("recognizes files by extension, whatever the reported type", () => {
    expect(resolveDocumentType("cours.MD", "")?.mimeType).toBe("text/markdown");
    expect(resolveDocumentType("notes.md", "application/octet-stream")?.kind).toBe("text");
    expect(resolveDocumentType("slides.pptx", "")?.kind).toBe("pptx");
    expect(resolveDocumentType("photo.JPG", "")?.mimeType).toBe("image/jpeg");
  });

  it("falls back to the MIME type without a known extension", () => {
    expect(resolveDocumentType("scan", "application/pdf")?.kind).toBe("pdf");
    expect(resolveDocumentType("texte", "text/plain; charset=utf-8")?.kind).toBe("text");
  });

  it("rejects unsupported files", () => {
    expect(resolveDocumentType("virus.exe", "application/x-msdownload")).toBeNull();
    expect(resolveDocumentType("sheet.xlsx", "")).toBeNull();
  });

  it("lists every type in the accept attribute", () => {
    expect(DOCUMENT_ACCEPT_ATTRIBUTE).toContain(".docx");
    expect(DOCUMENT_ACCEPT_ATTRIBUTE).toContain("image/webp");
  });
});

describe("toStorageSafeName", () => {
  it("removes accents, spaces and path characters", () => {
    expect(toStorageSafeName("Révision chapitre 1.pdf")).toBe("Revision-chapitre-1.pdf");
    expect(toStorageSafeName("../../etc/passwd")).toBe("etc-passwd");
  });

  it("never returns an empty name", () => {
    expect(toStorageSafeName("日本語.txt")).toBe("document.txt");
    expect(toStorageSafeName("")).toBe("document");
  });

  it("caps the length and keeps the extension", () => {
    const name = toStorageSafeName(`${"a".repeat(500)}.docx`);
    expect(name).toHaveLength(MAX_STORED_FILE_NAME_CHARS);
    expect(name.endsWith(".docx")).toBe(true);
  });

  it("strips leading and trailing dots and dashes", () => {
    expect(toStorageSafeName(".-cours-.-.pdf")).toBe("cours.pdf");
    expect(toStorageSafeName("notes...")).toBe("notes");
    expect(toStorageSafeName("a.b-c.txt")).toBe("a.b-c.txt");
    expect(toStorageSafeName("...")).toBe("document");
  });

  it("stays fast on a long run of dots and dashes not at the end", () => {
    const start = performance.now();
    const name = toStorageSafeName(`${".-".repeat(50_000)}x.pdf`);
    expect(name).toBe("x.pdf");
    expect(toStorageSafeName(`a${"-.".repeat(50_000)}`)).toBe("a");
    expect(performance.now() - start).toBeLessThan(500);
  });
});
