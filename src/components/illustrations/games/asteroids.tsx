import { Illustration, Sparkle } from "../illustration";

/** Stars of the night sky: x, y, radius. */
const STARS = [
  [12, 14, 1.2],
  [30, 52, 0.8],
  [52, 10, 1],
  [104, 12, 0.8],
  [116, 46, 1.2],
  [148, 54, 0.8],
  [20, 80, 1],
  [140, 84, 1],
] as const;

/** A round asteroid with its shadow and craters, and optionally its flame. */
function Rock({ cx, cy, r, flame }: { cx: number; cy: number; r: number; flame: boolean }) {
  return (
    <g>
      {flame ? (
        <>
          <path
            d={`M${cx - r * 0.7} ${cy - r * 0.5} Q${cx} ${cy - r * 3} ${cx + r * 0.7} ${cy - r * 0.5} Z`}
            className="fill-danger opacity-80"
          />
          <path
            d={`M${cx - r * 0.4} ${cy - r * 0.6} Q${cx} ${cy - r * 2.2} ${cx + r * 0.4} ${cy - r * 0.6} Z`}
            className="fill-accent"
          />
        </>
      ) : null}
      <circle cx={cx} cy={cy} r={r} className="fill-answer-d" />
      <circle
        cx={cx + r * 0.25}
        cy={cy + r * 0.25}
        r={r * 0.75}
        className="fill-background opacity-25"
      />
      <circle
        cx={cx - r * 0.35}
        cy={cy - r * 0.35}
        r={r * 0.22}
        className="fill-background opacity-40"
      />
      <circle
        cx={cx + r * 0.4}
        cy={cy - r * 0.1}
        r={r * 0.15}
        className="fill-background opacity-40"
      />
      <circle
        cx={cx - r * 0.1}
        cy={cy + r * 0.45}
        r={r * 0.18}
        className="fill-background opacity-40"
      />
    </g>
  );
}

/** Points of the explosion star around (0, 0). */
const BURST = Array.from({ length: 16 }, (_, i) => {
  const angle = (Math.PI * i) / 8;
  const radius = i % 2 === 0 ? 11 : 5;
  return `${(radius * Math.sin(angle)).toFixed(1)},${(-radius * Math.cos(angle)).toFixed(1)}`;
}).join(" ");

/** Asteroids: round rocks falling on a planet base; the cannon hits the lowest one. */
export function AsteroidsIllustration() {
  return (
    <Illustration background="fill-background" dark>
      {STARS.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className="fill-foreground opacity-70" />
      ))}
      {/* Ringed planet in the distance. */}
      <circle cx="138" cy="24" r="11" className="fill-secondary" />
      <ellipse
        cx="138"
        cy="24"
        rx="20"
        ry="5"
        transform="rotate(-15 138 24)"
        className="fill-none stroke-accent"
        strokeWidth="2"
      />
      <Rock cx={34} cy={34} r={11} flame />
      <Rock cx={124} cy={62} r={9} flame />
      {/* Targeted asteroid, hit by the laser. */}
      <circle
        cx="80"
        cy="48"
        r="23"
        className="fill-none stroke-accent"
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      <Rock cx={80} cy={48} r={18} flame={false} />
      <rect x="75" y="66" width="10" height="24" rx="5" className="fill-accent opacity-30" />
      <rect x="78" y="66" width="4" height="24" rx="2" className="fill-accent" />
      <polygon points={BURST} transform="translate(80 66)" className="fill-accent" />
      {/* Base: far ridge, ground, domes and cannon. */}
      <ellipse cx="80" cy="130" rx="110" ry="34" className="fill-primary-soft" />
      <ellipse cx="80" cy="134" rx="100" ry="32" className="fill-primary" />
      <path d="M30 104 a10 10 0 0 1 20 0 Z" className="fill-secondary" />
      <path d="M110 104 a10 10 0 0 1 20 0 Z" className="fill-secondary" />
      <rect x="77" y="86" width="6" height="10" rx="1" className="fill-foreground" />
      <path d="M68 104 a12 12 0 0 1 24 0 Z" className="fill-primary-strong" />
      <Sparkle x={58} y={74} size={3} />
    </Illustration>
  );
}
