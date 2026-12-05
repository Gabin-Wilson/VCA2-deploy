import { GAME_META, SURVIVAL_LIVES } from "@/lib/config/game";
import type { GameDefinition } from "@/lib/game/contract";

import { Survival } from "./survival";

/** Registration of the Survie mini-game. */
export const survival: GameDefinition = {
  id: "survival",
  name: "Survie",
  description: `${SURVIVAL_LIVES} vies, des questions de plus en plus dures : tiens le plus longtemps possible.`,
  ...GAME_META["survival"],
  component: Survival,
};
