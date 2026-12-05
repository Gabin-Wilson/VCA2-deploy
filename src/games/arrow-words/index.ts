import { GAME_META } from "@/lib/config/game";
import type { GameDefinition } from "@/lib/game/contract";

import { ArrowWords } from "./arrow-words";

/** Registration of the "Mots fléchés" mini-game. */
export const arrowWords: GameDefinition = {
  id: "arrow-words",
  name: "Mots fléchés",
  description: "Remplis la grille : chaque définition cache un mot du cours.",
  ...GAME_META["arrow-words"],
  component: ArrowWords,
};
