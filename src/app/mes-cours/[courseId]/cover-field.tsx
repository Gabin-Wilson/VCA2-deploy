"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type ChangeEvent } from "react";

import { CourseCover } from "@/components/illustrations/course-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  COVER_API_PATH,
  COVER_MIME_TYPES,
  COVERS_BUCKET,
  MAX_COVER_SIZE_BYTES,
} from "@/lib/config/storage";
import { adminAccessHeaders, type AdminAccess } from "@/lib/courses/admin-access";
import type { CoverUpload } from "@/lib/library/cover";
import { levelLabel, subjectLabel } from "@/lib/library/schemas";
import { getSupabaseBrowser } from "@/lib/supabase/browser";

/** Props of {@link CoverField}. */
export interface CoverFieldProps {
  access: AdminAccess;
  title: string;
  subject: string | null;
  level: string | null;
  /** Saved cover of the course, if any. */
  coverPath: string | null;
}

type Status = { kind: "idle" } | { kind: "busy" } | { kind: "error"; message: string };

const ACCEPT = Object.keys(COVER_MIME_TYPES).join(",");
const MAX_COVER_MB = MAX_COVER_SIZE_BYTES / (1024 * 1024);

/**
 * Cover image of the course: a preview of its library card, a file picker and
 * "Retirer l'image". The chosen file shows in the preview at once, then is
 * uploaded straight to Storage through a signed URL and recorded by the
 * server. Without a cover, the card shows the illustration of the subject.
 */
export function CoverField({ access, title, subject, level, coverPath }: CoverFieldProps) {
  const router = useRouter();
  const inputId = useId();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const busy = status.kind === "busy";

  // A local preview URL holds the file in memory until it is revoked.
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  async function callApi<T>(method: string, body: unknown): Promise<T> {
    const response = await fetch(COVER_API_PATH, {
      method,
      headers: { "content-type": "application/json", ...adminAccessHeaders(access) },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!response.ok || !data) throw new Error(data?.error ?? "L'envoi de l'image a échoué.");
    return data;
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!(file.type in COVER_MIME_TYPES)) {
      setStatus({ kind: "error", message: "Format d'image non accepté (PNG, JPEG ou WebP)." });
      return;
    }
    if (file.size > MAX_COVER_SIZE_BYTES) {
      setStatus({ kind: "error", message: `Image trop lourde (${MAX_COVER_MB} Mo au plus).` });
      return;
    }
    setPreviewUrl(URL.createObjectURL(file));
    setStatus({ kind: "busy" });
    try {
      const upload = await callApi<CoverUpload>("POST", { mimeType: file.type, size: file.size });
      const { error } = await getSupabaseBrowser()
        .storage.from(COVERS_BUCKET)
        .uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      if (error) throw new Error("L'envoi de l'image a échoué.");
      await callApi("PUT", { path: upload.path });
      setStatus({ kind: "idle" });
      router.refresh();
    } catch (error) {
      setPreviewUrl(null);
      setStatus({ kind: "error", message: (error as Error).message });
    }
  }

  async function handleRemove() {
    setStatus({ kind: "busy" });
    try {
      await callApi("DELETE", {});
      setPreviewUrl(null);
      setStatus({ kind: "idle" });
      router.refresh();
    } catch (error) {
      setStatus({ kind: "error", message: (error as Error).message });
    }
  }

  const hasCover = Boolean(previewUrl ?? coverPath);

  return (
    <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold">Aperçu dans la bibliothèque</p>
        {/* Same shape as a library card, so the teacher sees what students will see. */}
        <Card className="pointer-events-none flex flex-col gap-3 p-4" aria-hidden="true">
          <CourseCover coverPath={coverPath} previewUrl={previewUrl} subject={subject} />
          {subject || level ? (
            <div className="flex flex-wrap gap-2">
              {subject ? <Badge>{subjectLabel(subject)}</Badge> : null}
              {level ? <Badge>{levelLabel(level)}</Badge> : null}
            </div>
          ) : null}
          <p className="font-display text-lg font-semibold leading-tight">{title}</p>
        </Card>
      </div>
      <div className="flex flex-col gap-3">
        <label htmlFor={inputId} className="text-sm font-bold">
          Image de couverture
        </label>
        <input
          id={inputId}
          type="file"
          accept={ACCEPT}
          disabled={busy}
          onChange={handleFile}
          className="block w-full text-sm text-foreground file:mr-3 file:min-h-11 file:rounded-md file:border-0 file:bg-muted file:px-4 file:font-semibold file:text-foreground disabled:opacity-50"
        />
        <p className="text-sm text-muted-foreground">
          PNG, JPEG ou WebP, {MAX_COVER_MB} Mo au plus. Sans image, la carte montre
          l&apos;illustration de la matière.
        </p>
        {hasCover ? (
          <Button
            variant="secondary"
            onClick={() => void handleRemove()}
            disabled={busy}
            className="self-start"
          >
            Retirer l&apos;image
          </Button>
        ) : null}
        {busy ? (
          <p role="status" className="text-sm text-muted-foreground">
            Envoi en cours…
          </p>
        ) : null}
        {status.kind === "error" ? (
          <p role="alert" className="text-sm text-danger">
            {status.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
