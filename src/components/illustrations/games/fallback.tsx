import { Illustration } from "../illustration";

/** Generic game art, used for a game that has no illustration of its own. */
export function FallbackIllustration() {
  return (
    <Illustration>
      <rect x="22" y="38" width="116" height="52" rx="14" className="fill-secondary" />
      <rect x="40" y="62" width="24" height="6" rx="2" className="fill-on-secondary" />
      <rect x="49" y="53" width="6" height="24" rx="2" className="fill-on-secondary" />
      <circle cx="104" cy="70" r="6" className="fill-accent" />
      <circle cx="120" cy="58" r="6" className="fill-primary" />
    </Illustration>
  );
}
