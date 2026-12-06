import { Halo, Illustration, Sparkle } from "../illustration";

/** Rays of the bulb: angles in degrees, 0 pointing up. */
const RAYS = [-70, -40, 0, 40, 70];

/** General knowledge: a light bulb (a bright idea) above a pile of books. */
export function CultureGeneraleIllustration() {
  return (
    <Illustration background="fill-warning-soft">
      <Halo cy={50} />
      {RAYS.map((angle) => (
        <rect
          key={angle}
          x="78"
          y="2"
          width="4"
          height="9"
          rx="2"
          transform={`rotate(${angle} 80 38)`}
          className="fill-accent"
        />
      ))}
      <circle cx="80" cy="38" r="20" className="fill-accent" />
      <polygon points="69,52 91,52 88,64 72,64" className="fill-accent" />
      <path
        d="M72 42 l4 -6 l4 6 l4 -6 l4 6"
        className="fill-none stroke-warning"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <ellipse
        cx="72"
        cy="30"
        rx="4"
        ry="7"
        className="fill-card opacity-50"
        transform="rotate(25 72 30)"
      />
      <rect x="71" y="64" width="18" height="5" rx="1" className="fill-border-strong" />
      <rect x="73" y="70" width="14" height="5" rx="1" className="fill-border-strong" />
      {/* Pile of books. */}
      <rect x="46" y="82" width="70" height="10" rx="2" className="fill-success" />
      <rect x="36" y="92" width="88" height="11" rx="2" className="fill-primary" />
      <rect x="42" y="103" width="80" height="11" rx="2" className="fill-secondary" />
      <rect x="110" y="92" width="3" height="11" className="fill-card opacity-60" />
      <rect x="50" y="103" width="3" height="11" className="fill-card opacity-60" />
      <Sparkle x={124} y={30} size={6} />
      <Sparkle x={32} y={44} size={4} />
      <Sparkle x={140} y={70} size={3} className="fill-primary" />
    </Illustration>
  );
}
