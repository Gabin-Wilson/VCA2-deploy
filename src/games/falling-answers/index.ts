import { GAME_META } from "@/lib/config/game";
import type { GameDefinition } from "@/lib/game/contract";

import { FallingAnswers } from "./falling-answers";

/** Registration of the "Réponses qui tombent" mini-game. */
export const fallingAnswers: GameDefinition = {
  id: "falling-answers",
  name: "Réponses qui tombent",
  description: "Les réponses tombent : touche la bonne avant qu'elle touche le sol.",
  ...GAME_META["falling-answers"],
  component: FallingAnswers,
};
