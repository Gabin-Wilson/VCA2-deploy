import { Halo, Illustration, Sparkle } from "../illustration";

/** English: two speech bubbles saying hello. */
export function AnglaisIllustration() {
  return (
    <Illustration background="fill-danger-soft">
      <Halo />
      <rect x="14" y="16" width="86" height="48" rx="12" className="fill-primary" />
      <polygon points="32,62 26,82 52,62" className="fill-primary" />
      <text
        x="57"
        y="47"
        textAnchor="middle"
        className="fill-on-primary font-display"
        fontSize="20"
        fontWeight="700"
      >
        Hello!
      </text>
      <rect x="66" y="58" width="80" height="44" rx="12" className="fill-accent" />
      <polygon points="122,100 134,114 132,100" className="fill-accent" />
      <text
        x="106"
        y="87"
        textAnchor="middle"
        className="fill-on-accent font-display"
        fontSize="20"
        fontWeight="700"
      >
        Hi!
      </text>
      <Sparkle x={132} y={26} size={6} className="fill-secondary" />
      <Sparkle x={20} y={98} size={5} />
      <Sparkle x={148} y={46} size={3} />
    </Illustration>
  );
}
