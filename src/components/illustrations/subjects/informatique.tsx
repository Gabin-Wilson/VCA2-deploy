import { Illustration } from "../illustration";

/** Flat illustration for computer science: a screen and code brackets. */
export function InformatiqueIllustration() {
  return (
    <Illustration>
      <rect x="16" y="14" width="128" height="76" rx="4" className="fill-foreground" />
      <rect x="24" y="22" width="112" height="60" rx="2" className="fill-card" />
      <polyline
        points="56,38 40,52 56,66"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-primary"
      />
      <polyline
        points="104,38 120,52 104,66"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-primary"
      />
      <rect
        x="74"
        y="36"
        width="6"
        height="32"
        rx="2"
        transform="rotate(20 77 52)"
        className="fill-accent"
      />
      <rect x="68" y="90" width="24" height="12" className="fill-border-strong" />
      <rect x="48" y="102" width="64" height="8" rx="2" className="fill-border-strong" />
    </Illustration>
  );
}
