import { Halo, Illustration, Sparkle } from "../illustration";

/** Default flat illustration, used when the subject is missing or unknown: a playful set of shapes. */
export function FallbackIllustration() {
  return (
    <Illustration>
      <Halo />
      <circle cx="50" cy="46" r="24" className="fill-answer-a" />
      <rect
        x="84"
        y="22"
        width="46"
        height="46"
        rx="6"
        className="fill-answer-b"
        transform="rotate(12 107 45)"
      />
      <polygon points="40,104 72,68 104,104" className="fill-answer-c" />
      <circle cx="128" cy="92" r="13" className="fill-answer-d" />
      <circle cx="58" cy="40" r="6" className="fill-card opacity-40" />
      <Sparkle x={24} y={90} size={5} />
      <Sparkle x={140} y={20} size={4} />
      <Sparkle x={112} y={110} size={3} className="fill-secondary" />
    </Illustration>
  );
}
