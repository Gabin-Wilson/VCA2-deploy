import { Illustration } from "../illustration";

/** Flat illustration for French: an open book and a quill. */
export function FrancaisIllustration() {
  return (
    <Illustration>
      <polygon points="20,40 78,48 78,104 20,96" className="fill-primary" />
      <polygon points="140,40 82,48 82,104 140,96" className="fill-primary-soft" />
      <rect x="78" y="46" width="4" height="60" className="fill-border-strong" />
      <rect x="30" y="56" width="38" height="4" rx="2" className="fill-card" />
      <rect x="30" y="68" width="38" height="4" rx="2" className="fill-card" />
      <rect x="92" y="60" width="38" height="4" rx="2" className="fill-foreground" />
      <rect x="92" y="72" width="30" height="4" rx="2" className="fill-foreground" />
      <polygon points="146,10 118,34 122,40 150,18" className="fill-accent" />
      <polygon points="118,34 122,40 112,46" className="fill-danger" />
    </Illustration>
  );
}
