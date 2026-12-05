import type { GameDefinition } from "@/lib/game/contract";

import { QuizChrono } from "./quiz-chrono";

/** Registration of the Quiz chrono mini-game. */
export const quizChrono: GameDefinition = {
  id: "quiz-chrono",
  name: "Quiz chrono",
  description: "Réponds vite : plus tu es rapide, plus tu marques de points.",
  component: QuizChrono,
};
