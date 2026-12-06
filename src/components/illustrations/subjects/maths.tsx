import { Halo, Illustration, Sparkle } from "../illustration";

/** Ticks of the ruler, every 8 units, longer every other one. */
const RULER_TICKS = Array.from({ length: 11 }, (_, i) => i);

/** Mathematics: a set square, a ruler and a few operation signs. */
export function MathsIllustration() {
  return (
    <Illustration background="fill-primary-soft">
      <Halo />
      {/* Set square, with its triangular cut-out. */}
      <polygon points="22,102 22,30 94,102" className="fill-secondary" />
      <polygon points="32,92 32,56 68,92" className="fill-primary-soft" />
      {/* Ruler across the set square. */}
      <g transform="rotate(-24 104 78)">
        <rect x="52" y="68" width="104" height="20" rx="2" className="fill-accent" />
        {RULER_TICKS.map((i) => (
          <rect
            key={i}
            x={58 + i * 9}
            y="68"
            width="2"
            height={i % 2 === 0 ? 9 : 5}
            className="fill-foreground opacity-50"
          />
        ))}
      </g>
      {/* Plus, equals and divide signs. */}
      <rect x="118" y="20" width="22" height="6" rx="2" className="fill-primary" />
      <rect x="126" y="12" width="6" height="22" rx="2" className="fill-primary" />
      <rect x="46" y="14" width="22" height="5" rx="2" className="fill-danger" />
      <rect x="46" y="24" width="22" height="5" rx="2" className="fill-danger" />
      <rect x="120" y="100" width="22" height="5" rx="2" className="fill-success" />
      <circle cx="131" cy="93" r="3" className="fill-success" />
      <circle cx="131" cy="112" r="3" className="fill-success" />
      <Sparkle x={98} y={22} size={6} />
      <Sparkle x={146} y={58} size={4} />
      <Sparkle x={12} y={20} size={4} className="fill-primary" />
    </Illustration>
  );
}
