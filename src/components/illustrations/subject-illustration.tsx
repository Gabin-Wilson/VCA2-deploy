import type { ReactElement } from "react";
import type { SubjectKey } from "@/lib/library/schemas";
import type { IllustrationComponent } from "./illustration";
import { AnglaisIllustration } from "./subjects/anglais";
import { ArtsIllustration } from "./subjects/arts";
import { AutreIllustration } from "./subjects/autre";
import { CultureGeneraleIllustration } from "./subjects/culture-generale";
import { FallbackIllustration } from "./subjects/fallback";
import { FrancaisIllustration } from "./subjects/francais";
import { HistoireGeoIllustration } from "./subjects/histoire-geo";
import { InformatiqueIllustration } from "./subjects/informatique";
import { LanguesIllustration } from "./subjects/langues";
import { MathsIllustration } from "./subjects/maths";
import { PhilosophieIllustration } from "./subjects/philosophie";
import { PhysiqueChimieIllustration } from "./subjects/physique-chimie";
import { SesIllustration } from "./subjects/ses";
import { SvtIllustration } from "./subjects/svt";

/** The flat illustration of each library subject. */
export const SUBJECT_ILLUSTRATIONS: Record<SubjectKey, IllustrationComponent> = {
  maths: MathsIllustration,
  francais: FrancaisIllustration,
  "histoire-geo": HistoireGeoIllustration,
  svt: SvtIllustration,
  "physique-chimie": PhysiqueChimieIllustration,
  anglais: AnglaisIllustration,
  langues: LanguesIllustration,
  philosophie: PhilosophieIllustration,
  ses: SesIllustration,
  informatique: InformatiqueIllustration,
  arts: ArtsIllustration,
  "culture-generale": CultureGeneraleIllustration,
  autre: AutreIllustration,
};

/**
 * Illustration of a subject, with a default image for `null` or an unknown key.
 *
 * @param props.subject - Subject key of the course, if any.
 * @param props.className - Classes for the wrapper: the caller sets the width
 * (e.g. `w-full` or `w-24`); the height follows the 4:3 ratio. The SVG fills it.
 */
export function SubjectIllustration({
  subject,
  className,
}: {
  subject: string | null;
  className?: string;
}): ReactElement {
  const known = subject !== null && Object.hasOwn(SUBJECT_ILLUSTRATIONS, subject);
  const Component = known ? SUBJECT_ILLUSTRATIONS[subject as SubjectKey] : FallbackIllustration;
  return (
    <div
      className={`aspect-[4/3] overflow-hidden rounded-md [&>svg]:block [&>svg]:size-full ${className ?? ""}`}
    >
      <Component />
    </div>
  );
}
