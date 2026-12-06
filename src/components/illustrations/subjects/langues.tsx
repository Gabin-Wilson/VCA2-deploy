import { Halo, Illustration, Sparkle } from "../illustration";

/** Greetings in four languages around the globe: box, tail and text colours. */
const BUBBLES = [
  {
    x: 6,
    y: 10,
    word: "Hola",
    fill: "fill-secondary",
    text: "fill-on-secondary",
    tail: "50,36 58,44 44,36",
  },
  {
    x: 110,
    y: 10,
    word: "Ciao",
    fill: "fill-accent",
    text: "fill-on-accent",
    tail: "116,36 104,44 122,36",
  },
  {
    x: 6,
    y: 84,
    word: "Olá",
    fill: "fill-danger",
    text: "fill-on-danger",
    tail: "44,84 56,76 50,84",
  },
  {
    x: 110,
    y: 84,
    word: "Hallo",
    fill: "fill-success",
    text: "fill-on-success",
    tail: "116,84 104,76 122,84",
  },
] as const;

/** Other languages: a globe surrounded by greetings in several languages. */
export function LanguesIllustration() {
  return (
    <Illustration background="fill-primary-soft">
      <Halo />
      <circle cx="80" cy="60" r="30" className="fill-primary" />
      <ellipse
        cx="80"
        cy="60"
        rx="13"
        ry="30"
        className="fill-none stroke-primary-soft"
        strokeWidth="2.5"
      />
      <path
        d="M50 60 H110 M54 45 H106 M54 75 H106"
        className="stroke-primary-soft"
        strokeWidth="2.5"
      />
      <ellipse
        cx="70"
        cy="44"
        rx="5"
        ry="8"
        className="fill-card opacity-30"
        transform="rotate(-30 70 44)"
      />
      {BUBBLES.map((bubble) => (
        <g key={bubble.word}>
          <rect x={bubble.x} y={bubble.y} width="44" height="26" rx="8" className={bubble.fill} />
          <polygon points={bubble.tail} className={bubble.fill} />
          <text
            x={bubble.x + 22}
            y={bubble.y + 17}
            textAnchor="middle"
            className={`${bubble.text} font-display`}
            fontSize="11"
            fontWeight="700"
          >
            {bubble.word}
          </text>
        </g>
      ))}
      <Sparkle x={80} y={14} size={5} />
      <Sparkle x={80} y={106} size={4} className="fill-secondary" />
    </Illustration>
  );
}
