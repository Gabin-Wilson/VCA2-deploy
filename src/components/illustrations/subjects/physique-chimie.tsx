import { Halo, Illustration, Sparkle } from "../illustration";

/** Physics and chemistry: a bubbling flask, a beaker and an atom. */
export function PhysiqueChimieIllustration() {
  return (
    <Illustration background="fill-primary-soft">
      <Halo />
      {/* Atom: three orbits and the nucleus. */}
      {[0, 60, 120].map((angle) => (
        <ellipse
          key={angle}
          cx="118"
          cy="40"
          rx="26"
          ry="9"
          transform={`rotate(${angle} 118 40)`}
          className="fill-none stroke-primary"
          strokeWidth="3"
        />
      ))}
      <circle cx="118" cy="40" r="6" className="fill-accent" />
      <circle cx="142" cy="44" r="3" className="fill-danger" />
      {/* Flask: glass, liquid, bubbles, neck rim. */}
      <polygon
        points="44,48 58,48 82,102 20,102"
        className="fill-card stroke-border-strong"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect x="44" y="22" width="14" height="28" className="fill-card" />
      <path d="M44 22 V48 M58 22 V48" className="stroke-border-strong" strokeWidth="2.5" />
      <polygon points="33.5,74 68.5,74 81,101 21,101" className="fill-secondary" />
      <circle cx="44" cy="88" r="3.5" className="fill-card opacity-70" />
      <circle cx="58" cy="82" r="2.5" className="fill-card opacity-70" />
      <circle cx="64" cy="93" r="2.5" className="fill-card opacity-70" />
      <rect x="40" y="18" width="22" height="6" rx="2" className="fill-border-strong" />
      <circle cx="51" cy="10" r="3.5" className="fill-secondary" />
      <circle cx="59" cy="4" r="2.5" className="fill-secondary" />
      {/* Beaker with a green liquid and its graduations. */}
      <rect
        x="98"
        y="74"
        width="34"
        height="34"
        rx="3"
        className="fill-card stroke-border-strong"
        strokeWidth="2.5"
      />
      <rect x="100" y="90" width="30" height="16" rx="2" className="fill-success" />
      <rect x="100" y="80" width="8" height="2" className="fill-border-strong" />
      <rect x="100" y="86" width="5" height="2" className="fill-border-strong" />
      <Sparkle x={92} y={18} size={5} />
      <Sparkle x={146} y={92} size={4} />
    </Illustration>
  );
}
