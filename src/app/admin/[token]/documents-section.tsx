import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

/** Props of {@link DocumentsSection}. */
export interface DocumentsSectionProps {
  /**
   * Slot for the document upload and AI generation panel. Left empty until
   * that panel is mounted here.
   */
  documentsSlot?: ReactNode;
}

/**
 * Section of the admin page where the teacher drops course documents and
 * generates questions with the AI. It only provides the frame and the slot.
 */
export function DocumentsSection({ documentsSlot }: DocumentsSectionProps) {
  return (
    <section id="documents" aria-labelledby="documents-title" className="flex flex-col gap-3">
      <h2 id="documents-title" className="font-display text-xl font-semibold">
        Documents et génération IA
      </h2>
      {documentsSlot ?? (
        <Card>
          <p className="text-muted-foreground">
            Dépose tes documents de cours pour générer des questions automatiquement. Cette fonction
            arrive bientôt ; en attendant, tu peux écrire tes questions à la main ci-dessous.
          </p>
        </Card>
      )}
    </section>
  );
}
