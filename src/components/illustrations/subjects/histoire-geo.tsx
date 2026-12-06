import { Illustration } from "../illustration";

/** Flat illustration for history and geography: a globe and a column. */
export function HistoireGeoIllustration() {
  return (
    <Illustration>
      <circle cx="56" cy="62" r="36" className="fill-primary" />
      <path d="M40 44 L62 36 L70 54 L52 66 Z" className="fill-success" />
      <path d="M62 78 L80 74 L73 92 L64 94 Z" className="fill-success" />
      <rect x="40" y="100" width="32" height="8" rx="2" className="fill-foreground" />
      <rect x="104" y="22" width="40" height="8" rx="2" className="fill-border-strong" />
      <rect
        x="110"
        y="30"
        width="28"
        height="64"
        strokeWidth="2"
        className="fill-card stroke-border-strong"
      />
      <rect x="114" y="30" width="4" height="64" className="fill-border-strong" />
      <rect x="130" y="30" width="4" height="64" className="fill-border-strong" />
      <rect x="100" y="94" width="48" height="12" rx="2" className="fill-border-strong" />
    </Illustration>
  );
}
