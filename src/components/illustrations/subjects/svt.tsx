import { Halo, Illustration, Sparkle } from "../illustration";

/** Life and earth sciences: a young plant in its pot, a ladybird and a cell. */
export function SvtIllustration() {
  return (
    <Illustration background="fill-success-soft">
      <Halo />
      {/* Stem and three leaves, each with its vein. */}
      <rect x="78" y="34" width="4" height="46" rx="2" className="fill-success" />
      <path d="M78 66 C60 66 42 56 36 36 C56 34 74 46 78 66 Z" className="fill-success" />
      <path d="M76 62 Q58 52 42 40" className="fill-none stroke-success-soft" strokeWidth="2" />
      <path d="M82 54 C98 52 116 40 122 20 C102 20 86 34 82 54 Z" className="fill-success" />
      <path d="M84 50 Q102 38 117 25" className="fill-none stroke-success-soft" strokeWidth="2" />
      <path d="M80 40 C70 32 70 20 80 8 C90 20 90 32 80 40 Z" className="fill-success" />
      {/* Pot: body, rim and a band. */}
      <polygon points="56,84 104,84 97,112 63,112" className="fill-answer-d" />
      <rect x="52" y="76" width="56" height="11" rx="2" className="fill-answer-d" />
      <rect x="52" y="76" width="56" height="4" rx="2" className="fill-foreground opacity-15" />
      {/* Ladybird on the right. */}
      <circle cx="130" cy="80" r="10" className="fill-danger" />
      <circle cx="130" cy="70" r="5" className="fill-foreground" />
      <rect x="129.5" y="71" width="1" height="19" className="fill-foreground" />
      <circle cx="125" cy="78" r="2" className="fill-foreground" />
      <circle cx="135" cy="78" r="2" className="fill-foreground" />
      <circle cx="126" cy="85" r="1.6" className="fill-foreground" />
      <circle cx="134" cy="85" r="1.6" className="fill-foreground" />
      {/* A cell with its nucleus. */}
      <circle cx="26" cy="90" r="12" className="fill-card stroke-success" strokeWidth="2.5" />
      <circle cx="29" cy="88" r="4" className="fill-secondary" />
      <Sparkle x={128} y={44} size={5} />
      <Sparkle x={22} y={56} size={4} />
    </Illustration>
  );
}
