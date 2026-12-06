import { Illustration, Sparkle } from "../illustration";

const CELL = 22;
const GAP = 3;
const ORIGIN_X = 30;
const ORIGIN_Y = 20;

/**
 * Cells of the 4 x 3 grid: `>` and `v` are clue cells with their arrow, a
 * letter is a found letter, `.` an empty letter cell.
 */
const GRID = [">JEU", "v.N.", "QUIZ"];

/** Arrow words: a grid on a sheet of paper, some words found, and a pencil. */
export function ArrowWordsIllustration() {
  return (
    <Illustration background="fill-success-soft">
      <g transform="rotate(-4 80 60)">
        <rect x="20" y="10" width="116" height="94" rx="3" className="fill-card" />
        {GRID.flatMap((row, r) =>
          [...row].map((cell, c) => {
            const x = ORIGIN_X + c * (CELL + GAP);
            const y = ORIGIN_Y + r * (CELL + GAP);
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
                    d={`M${x + 5} ${y + 9} H${x + 12} V${y + 6} L${x + 17} ${y + 11} L${x + 12} ${y + 16} V${y + 13} H${x + 5} Z`}
                    className="fill-on-success"
                  />
                ) : null}
                {cell === "v" ? (
                  <path
                    d={`M${x + 9} ${y + 5} V${y + 12} H${x + 6} L${x + 11} ${y + 17} L${x + 16} ${y + 12} H${x + 13} V${y + 5} Z`}
                    className="fill-on-success"
                  />
                ) : null}
                {!clue && cell !== "." ? (
                  <text
                    x={x + CELL / 2}
                    y={y + 16}
                    textAnchor="middle"
                    className="fill-foreground font-display"
                    fontSize="13"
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
