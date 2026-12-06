import { Halo, Illustration, Sparkle } from "../illustration";

/** Bars of the chart: left x, height and colour. */
const BARS = [
  [30, 26, "fill-primary"],
  [50, 42, "fill-secondary"],
  [70, 58, "fill-success"],
] as const;

/** Economics and social sciences: a rising bar chart, a pie chart and a stack of coins. */
export function SesIllustration() {
  return (
    <Illustration background="fill-success-soft">
      <Halo />
      <rect x="20" y="22" width="3" height="80" rx="1" className="fill-border-strong" />
      <rect x="20" y="99" width="88" height="3" rx="1" className="fill-border-strong" />
      {BARS.map(([x, height, fill]) => (
        <rect key={x} x={x} y={99 - height} width="14" height={height} rx="2" className={fill} />
      ))}
      {/* Trend arrow. */}
      <polyline
        points="30,66 50,52 66,58 96,28"
        className="fill-none stroke-danger"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon points="104,20 90,24 100,34" className="fill-danger" />
      {/* Pie chart. */}
      <circle cx="132" cy="34" r="17" className="fill-primary" />
      <path d="M132 34 L132 17 A17 17 0 0 1 149 34 Z" className="fill-accent" />
      {/* Coins, bottom first. */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <ellipse cx="132" cy={104 - i * 7} rx="15" ry="5" className="fill-warning" />
          <ellipse cx="132" cy={102 - i * 7} rx="15" ry="5" className="fill-accent" />
        </g>
      ))}
      <Sparkle x={112} y={62} size={5} />
      <Sparkle x={36} y={14} size={4} className="fill-primary" />
    </Illustration>
  );
}
