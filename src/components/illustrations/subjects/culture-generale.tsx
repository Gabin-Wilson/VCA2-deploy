import { Illustration } from "../illustration";

/** Flat illustration for general knowledge: a lightbulb. */
export function CultureGeneraleIllustration() {
  return (
    <Illustration>
      <circle cx="80" cy="50" r="30" className="fill-accent" />
      <polygon points="62,70 98,70 92,88 68,88" className="fill-accent" />
      <rect x="66" y="88" width="28" height="6" rx="2" className="fill-border-strong" />
      <rect x="68" y="98" width="24" height="6" rx="2" className="fill-border-strong" />
      <rect x="76" y="6" width="8" height="12" rx="2" className="fill-warning" />
      <rect x="28" y="46" width="12" height="8" rx="2" className="fill-warning" />
      <rect x="120" y="46" width="12" height="8" rx="2" className="fill-warning" />
      <rect
        x="40"
        y="16"
        width="12"
        height="8"
        rx="2"
        transform="rotate(40 46 20)"
        className="fill-warning"
      />
      <rect
        x="108"
        y="16"
        width="12"
        height="8"
        rx="2"
        transform="rotate(-40 114 20)"
        className="fill-warning"
      />
    </Illustration>
  );
}
