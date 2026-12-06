import { Illustration } from "../illustration";

/** Asteroids: a rock falling towards a planet, hit by a laser from a cannon. */
export function AsteroidsIllustration() {
  return (
    <Illustration>
      <rect width="160" height="120" rx="4" className="fill-secondary" />
      <circle cx="18" cy="16" r="1.5" className="fill-on-secondary" />
      <circle cx="140" cy="14" r="1.5" className="fill-on-secondary" />
      <circle cx="120" cy="52" r="1.5" className="fill-on-secondary" />
      <circle cx="30" cy="58" r="1.5" className="fill-on-secondary" />
      <circle cx="146" cy="84" r="1.5" className="fill-on-secondary" />
      <circle cx="80" cy="34" r="22" className="fill-accent" />
      <circle cx="72" cy="28" r="5" className="fill-border-strong" />
      <circle cx="90" cy="40" r="4" className="fill-border-strong" />
      <circle cx="84" cy="22" r="2.5" className="fill-border-strong" />
      <rect x="79" y="62" width="2" height="30" rx="1" className="fill-danger" />
      <ellipse cx="80" cy="132" rx="90" ry="34" className="fill-success" />
      <rect x="72" y="92" width="16" height="8" rx="2" className="fill-card" />
      <rect x="77" y="86" width="6" height="8" rx="1" className="fill-card" />
    </Illustration>
  );
}
