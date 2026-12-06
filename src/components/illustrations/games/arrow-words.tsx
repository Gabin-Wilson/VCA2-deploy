import { Illustration, Sparkle } from "../illustration";

const CELL = 19;
const GAP = 2;
const ORIGIN_X = 28;
const ORIGIN_Y = 16;

/**
 * A small but real arrow-words grid, 5 x 4. `>` and `v` are clue cells whose
 * arrow points into the first letter of their word, a letter is a found
 * letter, `.` an empty letter cell, a space no cell. The clue on the left of
 * row 2 gives MARS across; the two clues above give MER and ROI down, which
 * cross MARS on its M and its R. The I of ROI is still to find.
 */
const GRID = [" v v ", ">MARS", " E O ", " R . "];

/** Arrow words: a grid on a sheet of paper, two words found and one nearly, and a pencil. */
export function ArrowWordsIllustration() {
  return (
    <Illustration background="fill-success-soft">
      <g transform="rotate(-4 80 60)">
        <rect x="20" y="10" width="116" height="94" rx="3" className="fill-card" />
        {GRID.flatMap((row, r) =>
          [...row].map((cell, c) => {
            const x = ORIGIN_X + c * (CELL + GAP);
            const y = ORIGIN_Y + r * (CELL + GAP);
            if (cell === " ") return null;
            const clue = cell === ">" || cell === "v";
            return (
              <g key={`${r}-${c}`}>
                <rect
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  rx="2"
                  className={clue ? "fill-success" : "fill-card stroke-border-strong"}
                  strokeWidth={clue ? undefined : 1.5}
                />
                {cell === ">" ? (
                  <path
                    d={`M${x + 3} ${y + 8} H${x + 10} V${y + 5} L${x + 16} ${y + 9.5} L${x + 10} ${y + 14} V${y + 11} H${x + 3} Z`}
                    className="fill-on-success"
                  />
                ) : null}
                {cell === "v" ? (
                  <path
                    d={`M${x + 8} ${y + 3} V${y + 10} H${x + 5} L${x + 9.5} ${y + 16} L${x + 14} ${y + 10} H${x + 11} V${y + 3} Z`}
                    className="fill-on-success"
                  />
                ) : null}
                {!clue && cell !== "." ? (
                  <text
                    x={x + CELL / 2}
                    y={y + 14}
                    textAnchor="middle"
                    className="fill-foreground font-display"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {cell}
                  </text>
                ) : null}
              </g>
            );
          }),
        )}
      </g>
      {/* Pencil lying across the sheet. */}
      <g transform="rotate(-35 128 92)">
        <rect x="98" y="88" width="46" height="9" rx="1" className="fill-accent" />
        <rect x="144" y="88" width="8" height="9" rx="2" className="fill-danger" />
        <polygon points="98,88 98,97 88,92.5" className="fill-answer-c" />
        <polygon points="91.5,90.7 91.5,94.3 88,92.5" className="fill-foreground" />
      </g>
      <Sparkle x={14} y={22} size={5} />
      <Sparkle x={148} y={18} size={4} />
    </Illustration>
  );
}
