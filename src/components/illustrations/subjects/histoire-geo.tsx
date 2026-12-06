import { Halo, Illustration, Sparkle } from "../illustration";

/** History and geography: a globe on its stand and a flag planted on a hill. */
export function HistoireGeoIllustration() {
  return (
    <Illustration background="fill-warning-soft">
      <Halo cx={72} />
      {/* Globe: ocean, two continents, a highlight, then the meridian ring and the stand. */}
      <circle cx="68" cy="54" r="32" className="fill-primary" />
      <path
        d="M52 32 q10 -6 18 2 q5 8 -3 12 q-6 3 -7 9 q-9 -1 -11 -10 q-2 -8 3 -13 z"
        className="fill-success"
      />
      <path
        d="M76 58 q11 -3 15 6 q2 11 -8 15 q-9 1 -9 -8 q-4 -7 2 -13 z"
        className="fill-success"
      />
      <path d="M42 62 q6 -2 8 4 q-2 6 -8 4 z" className="fill-success" />
      <ellipse
        cx="56"
        cy="36"
        rx="5"
        ry="8"
        className="fill-card opacity-40"
        transform="rotate(-30 56 36)"
      />
      <path
        d="M68 16 A38 38 0 0 1 68 92"
        className="fill-none stroke-border-strong"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="66" y="90" width="5" height="12" className="fill-border-strong" />
      <rect x="52" y="100" width="34" height="7" rx="2" className="fill-border-strong" />
      {/* Hill and flag. */}
      <ellipse cx="128" cy="110" rx="30" ry="12" className="fill-success" />
      <rect x="124" y="30" width="3" height="72" rx="1" className="fill-border-strong" />
      <path d="M127 32 L152 39 L127 47 Z" className="fill-danger" />
      <Sparkle x={112} y={18} size={5} />
      <Sparkle x={20} y={20} size={4} />
      <Sparkle x={146} y={70} size={3} className="fill-primary" />
    </Illustration>
  );
}
