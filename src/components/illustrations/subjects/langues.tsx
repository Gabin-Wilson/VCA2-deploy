import { Illustration } from "../illustration";

/** Flat illustration for other languages: several speech bubbles. */
export function LanguesIllustration() {
  return (
    <Illustration>
      <rect x="12" y="14" width="56" height="40" rx="4" className="fill-answer-a" />
      <polygon points="22,54 22,68 38,54" className="fill-answer-a" />
      <rect x="92" y="10" width="56" height="40" rx="4" className="fill-answer-b" />
      <polygon points="136,50 136,64 120,50" className="fill-answer-b" />
      <rect x="50" y="60" width="60" height="42" rx="4" className="fill-answer-c" />
      <polygon points="64,102 64,114 80,102" className="fill-answer-c" />
      <circle cx="140" cy="86" r="14" className="fill-answer-d" />
      <circle cx="28" cy="34" r="4" className="fill-on-answer" />
      <circle cx="40" cy="34" r="4" className="fill-on-answer" />
      <circle cx="52" cy="34" r="4" className="fill-on-answer" />
      <circle cx="108" cy="30" r="4" className="fill-on-answer" />
      <circle cx="120" cy="30" r="4" className="fill-on-answer" />
      <circle cx="132" cy="30" r="4" className="fill-on-answer" />
      <circle cx="68" cy="81" r="4" className="fill-on-answer" />
      <circle cx="80" cy="81" r="4" className="fill-on-answer" />
      <circle cx="92" cy="81" r="4" className="fill-on-answer" />
    </Illustration>
  );
}
