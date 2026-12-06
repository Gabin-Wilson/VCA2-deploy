import { Illustration } from "../illustration";

/** Flat illustration for mathematics: a square, a circle, a triangle and plus and minus signs drawn as shapes. */
export function MathsIllustration() {
  return (
    <Illustration>
      <rect x="14" y="62" width="46" height="46" rx="2" className="fill-primary" />
      <circle cx="104" cy="40" r="24" className="fill-accent" />
      <polygon points="82,108 128,108 105,70" className="fill-secondary" />
      <rect x="30" y="20" width="26" height="6" rx="2" className="fill-foreground" />
      <rect x="40" y="10" width="6" height="26" rx="2" className="fill-foreground" />
      <rect x="132" y="70" width="18" height="6" rx="2" className="fill-success" />
      <rect x="132" y="86" width="18" height="6" rx="2" className="fill-danger" />
    </Illustration>
  );
}
