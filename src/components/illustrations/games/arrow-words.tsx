import { Illustration } from "../illustration";

const CELL = 28;
const GAP = 4;
const ORIGIN_X = 22;
const ORIGIN_Y = 12;

/** Cell kinds of the 4 x 3 grid: `c` is a clue cell, `l` a letter cell. */
const GRID = ["cccl", "clll", "llcl"];

/** Arrow words: a crossword grid with clue cells carrying an arrow. */
export function ArrowWordsIllustration() {
  return (
    <Illustration>
      {GRID.flatMap((row, r) =>
        [...row].map((kind, c) => {
          const x = ORIGIN_X + c * (CELL + GAP);
          const y = ORIGIN_Y + r * (CELL + GAP);
          return (
            <g key={`${r}-${c}`}>
              <rect
                x={x}
                y={y}
                width={CELL}
                height={CELL}
                rx="2"
                className={kind === "c" ? "fill-success" : "fill-card stroke-border-strong"}
                strokeWidth={kind === "c" ? undefined : 2}
              />
              {kind === "c" ? (
                <path
                  d={`M${x + 8} ${y + 14} H${x + 18} V${y + 10} L${x + 22} ${y + 15} L${x + 18} ${y + 20} V${y + 16} H${x + 8}Z`}
                  className="fill-success-soft"
                />
              ) : (
                <rect
                  x={x + 9}
                  y={y + 12}
                  width="10"
                  height="4"
                  rx="1"
                  className="fill-border-strong"
                />
              )}
            </g>
          );
        }),
      )}
    </Illustration>
  );
}
