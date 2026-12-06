import { Halo, Illustration, Sparkle } from "../illustration";

/** Philosophy: the owl of wisdom perched on a book, wondering. */
export function PhilosophieIllustration() {
  return (
    <Illustration background="fill-warning-soft">
      <Halo />
      {/* Book under the owl. */}
      <rect x="38" y="100" width="84" height="12" rx="2" className="fill-primary" />
      <rect x="40" y="100" width="80" height="4" className="fill-card" />
      {/* Body, ears, wings, belly. */}
      <polygon points="54,42 56,22 70,34" className="fill-answer-d" />
      <polygon points="106,42 104,22 90,34" className="fill-answer-d" />
      <ellipse cx="80" cy="66" rx="30" ry="36" className="fill-answer-d" />
      <path
        d="M52 62 C44 80 50 96 62 100 C58 86 58 74 52 62 Z"
        className="fill-foreground opacity-20"
      />
      <path
        d="M108 62 C116 80 110 96 98 100 C102 86 102 74 108 62 Z"
        className="fill-foreground opacity-20"
      />
      <ellipse cx="80" cy="80" rx="18" ry="20" className="fill-answer-c" />
      <path
        d="M72 76 l3 3 l3 -3 M82 76 l3 3 l3 -3 M77 86 l3 3 l3 -3"
        className="fill-none stroke-answer-d"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Eyes and beak. */}
      <circle cx="68" cy="54" r="11" className="fill-card" />
      <circle cx="92" cy="54" r="11" className="fill-card" />
      <circle cx="70" cy="55" r="5" className="fill-foreground" />
      <circle cx="94" cy="55" r="5" className="fill-foreground" />
      <circle cx="72" cy="52.5" r="1.7" className="fill-card" />
      <circle cx="96" cy="52.5" r="1.7" className="fill-card" />
      <polygon points="76,63 84,63 80,71" className="fill-accent" />
      <rect x="68" y="97" width="8" height="4" rx="2" className="fill-accent" />
      <rect x="84" y="97" width="8" height="4" rx="2" className="fill-accent" />
      {/* Thought: a question mark and its bubbles. */}
      <circle cx="114" cy="38" r="2.5" className="fill-secondary" />
      <circle cx="120" cy="30" r="3.5" className="fill-secondary" />
      <text x="126" y="30" className="fill-secondary font-display" fontSize="32" fontWeight="700">
        ?
      </text>
      <Sparkle x={24} y={26} size={5} />
      <Sparkle x={140} y={84} size={4} />
    </Illustration>
  );
}
