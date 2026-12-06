import { Illustration } from "../illustration";

/** Flat illustration for arts: a palette and a brush. */
export function ArtsIllustration() {
  return (
    <Illustration>
      <path
        d="M20 66 C20 30 56 14 92 22 C120 28 128 50 112 62 C100 70 108 82 96 92 C70 112 20 100 20 66 Z"
        className="fill-answer-c"
      />
      <circle cx="46" cy="52" r="8" className="fill-danger" />
      <circle cx="68" cy="38" r="8" className="fill-primary" />
      <circle cx="92" cy="40" r="8" className="fill-success" />
      <circle cx="44" cy="78" r="8" className="fill-secondary" />
      <circle cx="82" cy="78" r="9" className="fill-muted" />
      <rect
        x="126"
        y="40"
        width="10"
        height="56"
        rx="2"
        transform="rotate(20 131 68)"
        className="fill-foreground"
      />
      <polygon points="116,30 134,36 128,56 112,46" className="fill-accent" />
    </Illustration>
  );
}
