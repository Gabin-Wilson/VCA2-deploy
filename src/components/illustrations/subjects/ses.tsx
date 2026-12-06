import { Illustration } from "../illustration";

/** Flat illustration for economics and social sciences: a bar chart and coins. */
export function SesIllustration() {
  return (
    <Illustration>
      <rect x="14" y="70" width="22" height="38" rx="2" className="fill-answer-a" />
      <rect x="42" y="48" width="22" height="60" rx="2" className="fill-answer-b" />
      <rect x="70" y="28" width="22" height="80" rx="2" className="fill-answer-c" />
      <rect x="10" y="108" width="86" height="4" rx="2" className="fill-border-strong" />
      <circle cx="124" cy="94" r="18" className="fill-accent" />
      <circle cx="124" cy="94" r="10" fill="none" strokeWidth="4" className="stroke-on-accent" />
      <circle cx="136" cy="50" r="14" className="fill-accent" />
      <circle cx="136" cy="50" r="7" fill="none" strokeWidth="3" className="stroke-on-accent" />
    </Illustration>
  );
}
