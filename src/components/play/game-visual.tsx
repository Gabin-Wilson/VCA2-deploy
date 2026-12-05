import { REVIEW_GAME_ID, type RunGameId } from "@/lib/config/game";

/** Colour tile and icon of a mini-game (or of the review), used on its card and in its top bar. */
interface GameVisual {
  /** Classes of the square tile behind the icon. */
  tile: string;
  /** SVG paths drawn with `currentColor`, Lucide style on a 24px grid. */
  paths: string[];
}

const VISUALS: Record<RunGameId, GameVisual> = {
  [REVIEW_GAME_ID]: {
    tile: "bg-primary text-on-primary",
    paths: ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5"],
  },
  "quiz-chrono": {
    tile: "bg-answer-a-key text-on-answer-key",
    paths: ["M10 2h4", "M12 14l3-3", "M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z"],
  },
  survival: {
    tile: "bg-danger text-on-danger",
    paths: [
      "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
    ],
  },
  "falling-answers": {
    tile: "bg-answer-b-key text-on-answer-key",
    paths: ["M12 3v14", "m19 10-7 7-7-7", "M5 21h14"],
  },
  asteroids: {
    tile: "bg-accent text-on-accent",
    paths: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M9 9h.01", "M15 11h.01", "M11 15h.01"],
  },
  // A grid of letter cells with an arrow, like the clue cells of the game.
  "arrow-words": {
    tile: "bg-success text-on-success",
    paths: ["M3 3h18v18H3z", "M3 9h18", "M9 3v18", "M15 9v12", "M9 15h12", "m4.5 6 1.5-1.5L7.5 6"],
  },
};

// A game added later without its own visual still gets a tile.
const FALLBACK: GameVisual = {
  tile: "bg-secondary text-on-secondary",
  paths: [
    "M6 12h4",
    "M8 10v4",
    "M15 13h.01",
    "M18 11h.01",
    "M17.32 5H6.68a4 4 0 0 0-3.98 3.59L2 15a3 3 0 0 0 5.3 1.9L9 15h6l1.7 1.9A3 3 0 0 0 22 15l-.7-6.41A4 4 0 0 0 17.32 5Z",
  ],
};

/** Props of {@link GameIcon}. */
export interface GameIconProps {
  /** A mini-game id or `REVIEW_GAME_ID`; an unknown id gets a generic tile. */
  gameId: string;
  /** Tile side in Tailwind size units: `size-10` by default. */
  className?: string;
}

/** Square colour tile with the game's icon; decorative, the game name is always next to it. */
export function GameIcon({ gameId, className = "size-10" }: GameIconProps) {
  const visual = (VISUALS as Partial<Record<string, GameVisual>>)[gameId] ?? FALLBACK;
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-md ${visual.tile} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-3/5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {visual.paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </span>
  );
}
