/**
 * Lives left after an answer: a wrong answer (or a timeout) costs one life,
 * never going below zero.
 */
export function nextLives(lives: number, correct: boolean): number {
  return correct ? lives : Math.max(0, lives - 1);
}

/**
 * Whether the run ends once the question at `index` (0-based) has been
 * answered: no life left, or it was the last question.
 */
export function isGameOver(lives: number, index: number, total: number): boolean {
  return lives <= 0 || index + 1 >= total;
}
