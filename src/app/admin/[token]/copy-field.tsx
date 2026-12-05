"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Props of {@link CopyField}. */
export interface CopyFieldProps {
  /** Id of the read-only input, used by its label. */
  id: string;
  /** Accessible name of the field. */
  label: string;
  /** Text shown and copied. */
  value: string;
}

/**
 * Read-only field with a copy button. The text stays selectable so the
 * teacher can still copy it by hand when the clipboard API is unavailable.
 */
export function CopyField({ id, label, value }: CopyFieldProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          aria-label={label}
          readOnly
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          className="font-mono text-sm"
        />
        <Button variant="secondary" onClick={copy} className="shrink-0">
          Copier
        </Button>
      </div>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {status === "copied" ? "Lien copié." : null}
        {status === "failed"
          ? "Copie impossible : sélectionne le texte et copie-le à la main."
          : null}
      </p>
    </div>
  );
}
