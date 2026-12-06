import { Illustration } from "../illustration";

/** Falling answers: answer cards dropping from the sky onto the ground. */
export function FallingAnswersIllustration() {
  return (
    <Illustration>
      <rect width="160" height="92" rx="4" className="fill-primary-soft" />
      <circle cx="132" cy="22" r="9" className="fill-warning" />
      <rect x="14" y="10" width="34" height="14" rx="4" className="fill-answer-b" />
      <rect x="62" y="30" width="34" height="14" rx="4" className="fill-answer-a" />
      <rect x="108" y="48" width="34" height="14" rx="4" className="fill-answer-c" />
      <rect x="31" y="27" width="2" height="12" rx="1" className="fill-answer-b-key" />
      <rect x="79" y="47" width="2" height="12" rx="1" className="fill-answer-a-key" />
      <rect x="125" y="65" width="2" height="10" rx="1" className="fill-answer-c-key" />
      <rect x="0" y="92" width="160" height="28" className="fill-success" />
      <rect x="0" y="92" width="160" height="4" className="fill-border-strong" />
      <rect x="22" y="76" width="34" height="14" rx="4" className="fill-answer-d" />
      <rect x="22" y="76" width="34" height="3" rx="1" className="fill-answer-d-key" />
    </Illustration>
  );
}
