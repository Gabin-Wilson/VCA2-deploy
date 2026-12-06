import { Halo, Illustration, Sparkle } from "../illustration";

/** Paint blobs on the palette: x, y, colour. */
const PAINTS = [
  [48, 58, "fill-danger"],
  [64, 42, "fill-accent"],
  [86, 40, "fill-success"],
  [106, 52, "fill-primary"],
  [46, 82, "fill-secondary"],
] as const;

/** Arts: a painter's palette with its paints, and a brush. */
export function ArtsIllustration() {
  return (
    <Illustration background="fill-danger-soft">
      <Halo />
      <path
        d="M28 66 C28 40 56 26 84 28 C112 30 130 46 126 66 C122 84 104 80 96 88 C88 96 96 106 82 108 C54 110 28 94 28 66 Z"
        className="fill-answer-c"
      />
      <circle cx="86" cy="92" r="7" className="fill-danger-soft" />
      {PAINTS.map(([x, y, fill]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="8" className={fill} />
      ))}
      {/* Brush, tip dipped in red. */}
      <g transform="rotate(-38 128 66)">
        <rect x="124" y="22" width="8" height="54" rx="3" className="fill-primary-strong" />
        <rect x="123" y="76" width="10" height="9" className="fill-border-strong" />
        <path d="M123 85 H133 L128 101 Z" className="fill-danger" />
      </g>
      <circle cx="140" cy="102" r="4" className="fill-secondary" />
      <circle cx="150" cy="94" r="2.5" className="fill-secondary" />
      <Sparkle x={24} y={24} size={6} />
      <Sparkle x={138} y={22} size={4} className="fill-secondary" />
    </Illustration>
  );
}
