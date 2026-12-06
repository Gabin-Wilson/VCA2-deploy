import { Halo, Illustration, Sparkle } from "../illustration";

/** Code lines on the screen: x, y, width, colour. */
const CODE = [
  [46, 36, 18, "fill-secondary"],
  [68, 36, 28, "fill-primary"],
  [54, 46, 30, "fill-accent"],
  [88, 46, 16, "fill-success"],
  [54, 56, 16, "fill-danger"],
  [74, 56, 30, "fill-primary"],
  [46, 66, 14, "fill-secondary"],
] as const;

/** Computer science: a laptop showing coloured code, and a chip. */
export function InformatiqueIllustration() {
  return (
    <Illustration background="fill-primary-soft">
      <Halo />
      <rect x="32" y="22" width="96" height="64" rx="5" className="fill-primary-strong" />
      <rect x="38" y="28" width="84" height="52" rx="2" className="fill-card" />
      {CODE.map(([x, y, width, fill]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={width} height="5" rx="2" className={fill} />
      ))}
      <rect x="64" y="64" width="3" height="9" className="fill-foreground" />
      <polygon points="22,88 138,88 150,100 10,100" className="fill-border-strong" />
      <rect x="68" y="88" width="24" height="4" rx="1" className="fill-muted" />
      {/* Chip with its pins. */}
      <rect x="122" y="6" width="26" height="26" rx="3" className="fill-secondary" />
      <rect x="129" y="13" width="12" height="12" rx="1" className="fill-accent" />
      {[0, 1, 2].map((i) => (
        <g key={i} className="fill-secondary">
          <rect x={127 + i * 7} y="2" width="2" height="4" />
          <rect x={127 + i * 7} y="32" width="2" height="4" />
          <rect x="118" y={11 + i * 7} width="4" height="2" />
          <rect x="148" y={11 + i * 7} width="4" height="2" />
        </g>
      ))}
      <Sparkle x={18} y={22} size={5} />
      <Sparkle x={146} y={66} size={4} />
    </Illustration>
  );
}
