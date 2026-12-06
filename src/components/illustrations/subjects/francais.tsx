import { Halo, Illustration, Sparkle } from "../illustration";

/** Lines of text on each page: left x, width. */
const LEFT_LINES = [
  [36, 34],
  [36, 30],
  [36, 34],
  [36, 22],
] as const;
const RIGHT_LINES = [
  [90, 34],
  [90, 34],
  [90, 26],
  [90, 32],
] as const;

/** French: an open book with its bookmark, a pen and a few letters. */
export function FrancaisIllustration() {
  return (
    <Illustration background="fill-warning-soft">
      <Halo />
      {/* Cover behind the pages, then the two pages and the spine. */}
      <rect x="20" y="44" width="120" height="60" rx="3" className="fill-primary-strong" />
      <polygon points="26,38 78,46 78,100 26,94" className="fill-card" />
      <polygon points="82,46 134,38 134,94 82,100" className="fill-card" />
      <rect x="78" y="46" width="4" height="54" className="fill-border-strong" />
      {LEFT_LINES.map(([x, width], i) => (
        <rect
          key={`l${i}`}
          x={x}
          y={56 + i * 9}
          width={width}
          height="3"
          rx="1.5"
          className="fill-border-strong"
        />
      ))}
      {RIGHT_LINES.map(([x, width], i) => (
        <rect
          key={`r${i}`}
          x={x}
          y={56 + i * 9}
          width={width}
          height="3"
          rx="1.5"
          className="fill-border-strong"
        />
      ))}
      <polygon points="112,40 120,39 120,112 116,107 112,112" className="fill-danger" />
      {/* Pen, nib down, writing on the right page. */}
      <g transform="rotate(38 132 30)">
        <rect x="127" y="-2" width="10" height="40" rx="3" className="fill-accent" />
        <rect x="127" y="30" width="10" height="5" className="fill-border-strong" />
        <polygon points="127,35 137,35 132,47" className="fill-foreground" />
      </g>
      <text x="30" y="30" className="fill-secondary font-display" fontSize="22" fontWeight="700">
        Aa
      </text>
      <Sparkle x={78} y={20} size={5} />
      <Sparkle x={148} y={66} size={4} />
    </Illustration>
  );
}
