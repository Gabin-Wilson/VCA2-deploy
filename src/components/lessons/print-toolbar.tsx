"use client";

import Link from "next/link";

import { Button, buttonClasses } from "@/components/ui/button";

/**
 * Bar above the printable sheets: back to the course, and "Télécharger en PDF",
 * which opens the browser's print dialog (its "Save as PDF" printer makes the
 * file). Never printed itself.
 */
export function PrintToolbar({ backHref, backLabel }: { backHref: string; backLabel: string }) {
  return (
    <div className="no-print mx-auto flex w-full max-w-[210mm] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <Link href={backHref} className={buttonClasses({ variant: "ghost" })}>
        ← {backLabel}
      </Link>
      <div className="flex flex-col items-stretch gap-1 sm:items-end">
        <Button size="lg" onClick={() => window.print()}>
          Télécharger en PDF
        </Button>
        <p className="text-sm text-muted-foreground">
          Choisis « Enregistrer au format PDF » comme imprimante.
        </p>
      </div>
    </div>
  );
}
