import { Illustration } from "../illustration";

/** Flat illustration for physics and chemistry: a flask and an atom. */
export function PhysiqueChimieIllustration() {
  return (
    <Illustration>
      <rect x="30" y="14" width="22" height="30" className="fill-border-strong" />
      <polygon
        points="30,44 52,44 72,98 10,98"
        strokeWidth="3"
        className="fill-card stroke-border-strong"
      />
      <polygon points="18,76 64,76 72,98 10,98" className="fill-answer-b" />
      <rect x="26" y="10" width="30" height="8" rx="2" className="fill-foreground" />
      <circle cx="40" cy="62" r="4" className="fill-answer-b-key" />
      <ellipse
        cx="116"
        cy="60"
        rx="34"
        ry="12"
        fill="none"
        strokeWidth="4"
        className="stroke-primary"
      />
      <ellipse
        cx="116"
        cy="60"
        rx="34"
        ry="12"
        transform="rotate(60 116 60)"
        fill="none"
        strokeWidth="4"
        className="stroke-primary"
      />
      <ellipse
        cx="116"
        cy="60"
        rx="34"
        ry="12"
        transform="rotate(-60 116 60)"
        fill="none"
        strokeWidth="4"
        className="stroke-primary"
      />
      <circle cx="116" cy="60" r="8" className="fill-accent" />
    </Illustration>
  );
}
