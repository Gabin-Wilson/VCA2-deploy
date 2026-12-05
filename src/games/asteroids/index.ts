import { GAME_META } from "@/lib/config/game";
import type { GameDefinition } from "@/lib/game/contract";

import { Asteroids } from "./asteroids";

/** Registration of the "Astéroïdes" mini-game. */
export const asteroids: GameDefinition = {
  id: "asteroids",
  name: "Astéroïdes",
  description: "Tape le bon nombre pour détruire l'astéroïde avant qu'il touche ta base.",
  ...GAME_META.asteroids,
  component: Asteroids,
};
