import { Illustration } from "../illustration";

/** Flat illustration for philosophy: a thinking head with a question dot. */
export function PhilosophieIllustration() {
  return (
    <Illustration>
      <circle cx="68" cy="54" r="30" className="fill-secondary" />
      <rect x="44" y="76" width="48" height="32" rx="2" className="fill-secondary" />
      <rect x="40" y="104" width="56" height="6" rx="2" className="fill-border-strong" />
      <circle cx="78" cy="48" r="6" className="fill-card" />
      <circle cx="80" cy="48" r="3" className="fill-foreground" />
      <circle cx="116" cy="38" r="5" className="fill-accent" />
      <circle cx="130" cy="24" r="8" className="fill-accent" />
      <path
        d="M128 78 Q128 66 142 66 Q156 66 156 78 Q156 86 146 90 L146 96"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        className="stroke-foreground"
      />
      <circle cx="146" cy="108" r="4" className="fill-foreground" />
    </Illustration>
  );
}
