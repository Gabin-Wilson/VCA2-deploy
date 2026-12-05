import { ANSWER_FORMATS, type AnswerFormat } from "@/lib/config/answers";
import { GAME_IDS, GAME_META, type GameId } from "@/lib/config/game";

/** Counts the questions of each answer format; every format is present. */
export function countByFormat(
  questions: readonly { answerFormat: AnswerFormat }[],
): Record<AnswerFormat, number> {
  const counts = Object.fromEntries(ANSWER_FORMATS.map((format) => [format, 0])) as Record<
    AnswerFormat,
    number
  >;
  for (const { answerFormat } of questions) counts[answerFormat] += 1;
  return counts;
}

/** Number of questions of a course a mini-game can play, whatever the teacher chose. */
export function compatibleQuestionCount(
  gameId: GameId,
  formatCounts: Record<AnswerFormat, number>,
): number {
  return GAME_META[gameId].answerFormats.reduce((sum, format) => sum + formatCounts[format], 0);
}

/**
 * Whether a course can offer a mini-game: the teacher did not disable it and
 * the course has at least `minQuestions` questions of the game's formats.
 */
export function isGameAvailable(
  gameId: GameId,
  formatCounts: Record<AnswerFormat, number>,
  disabledGames: readonly string[],
): boolean {
  if (disabledGames.includes(gameId)) return false;
  return compatibleQuestionCount(gameId, formatCounts) >= GAME_META[gameId].minQuestions;
}

/**
 * Ids of the mini-games a course can offer, in registry order.
 *
 * @param formatCounts Number of questions of the course per answer format.
 * @param disabledGames Game ids the teacher hid (unknown ids are ignored).
 */
export function availableGameIds(
  formatCounts: Record<AnswerFormat, number>,
  disabledGames: readonly string[],
): GameId[] {
  return GAME_IDS.filter((id) => isGameAvailable(id, formatCounts, disabledGames));
}
