import { Illustration } from "../illustration";

/** Flat illustration for English: two speech bubbles. */
export function AnglaisIllustration() {
  return (
    <Illustration>
      <rect x="16" y="16" width="86" height="52" rx="4" className="fill-primary" />
      <polygon points="30,68 30,88 52,68" className="fill-primary" />
      <rect x="30" y="30" width="58" height="6" rx="2" className="fill-on-primary" />
      <rect x="30" y="46" width="38" height="6" rx="2" className="fill-on-primary" />
      <rect x="62" y="52" width="82" height="48" rx="4" className="fill-accent" />
      <polygon points="130,100 130,114 112,100" className="fill-accent" />
      <rect x="76" y="66" width="54" height="6" rx="2" className="fill-on-accent" />
      <rect x="76" y="80" width="34" height="6" rx="2" className="fill-on-accent" />
    </Illustration>
  );
}
