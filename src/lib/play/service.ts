import "server-only";

import {
  type GameId,
  QUESTIONS_PER_RUN,
  REVIEW_GAME_ID,
  type RunGameId,
  SURVIVAL_LIVES,
} from "@/lib/config/game";
import { rowToQuestion } from "@/lib/courses/mappers";
import { availableGameIds, countByFormat, isGameAvailable } from "@/lib/game/availability";
import { orderByDifficulty, questionsForGame, toPublicQuestion } from "@/lib/game/progression";
import { getLesson } from "@/lib/lessons/service";
import type { Lesson } from "@/lib/lessons/types";
import { generateSecretToken, hashToken, normalizeShareCode } from "@/lib/security/tokens";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { CourseRow } from "@/lib/supabase/types";

import { isPlayerTokenValid } from "./auth";
import type { AnswerResult, JoinResponse, StartRunResponse } from "./client-types";
import { PlayError } from "./errors";
import {
  answerKindRefusal,
  type Grade,
  gradeAnswer,
  gradeTypedAnswer,
  typedGradingFormat,
} from "./grading";
import type { AnswerRequest } from "./schemas";

/** Postgres error code of a unique violation. */
const UNIQUE_VIOLATION = "23505";

const COURSE_NOT_FOUND = "Cours introuvable";
const RUN_FINISHED = "Cette partie est terminée, lance-en une nouvelle";
/** Error messages raised by `record_answer` (see the migration). */
const DB_QUESTION_NOT_IN_RUN = "question_not_in_run";
const DB_RUN_OVER = "run_over";
const NICKNAME_TAKEN = "Ce pseudo est déjà pris dans ce cours";
const BAD_PLAYER = "Joueur non reconnu, rejoins le cours à nouveau";
const NO_QUESTIONS = "Ce cours ne contient pas encore de questions";
const GAME_UNAVAILABLE = "Ce jeu n'est pas disponible pour ce cours";
const NO_MISTAKES = "Aucune erreur à revoir pour l'instant. Joue une partie, puis reviens ici !";
const RUN_NOT_FOUND = "Partie introuvable";
const QUESTION_NOT_FOUND = "Question introuvable";
const TYPED_FORMAT_REFUSED = "Cette question ne peut pas être répondue en tapant";
const ALREADY_ANSWERED = "Question déjà répondue";

/** The public part of a published course: never the admin token hash. */
export type PublishedCourse = Pick<CourseRow, "id" | "title" | "share_code" | "disabled_games">;

/** A player whose token has been checked. */
export interface AuthenticatedPlayer {
  id: string;
  courseId: string;
  nickname: string;
}

/**
 * Finds a published course by its share code (normalised first). Drafts are
 * treated as unknown so a code cannot be probed before publication.
 *
 * @returns The course, or `null` when none matches.
 * @throws If the database query fails.
 */
export async function getPublishedCourseByShareCode(code: string): Promise<PublishedCourse | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("courses")
    .select("id, title, share_code, disabled_games")
    .eq("share_code", normalizeShareCode(code))
    .eq("status", "published")
    .maybeSingle();
  if (error) throw new Error(`Course lookup failed: ${error.message}`);
  return data;
}

/**
 * Ids of the mini-games a published course offers: not disabled by the
 * teacher and fed by enough questions of the right answer formats.
 *
 * @throws If the database query fails.
 */
export async function listAvailableGameIds(course: PublishedCourse): Promise<GameId[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("questions")
    .select("answer_format")
    .eq("course_id", course.id);
  if (error) throw new Error(`Questions lookup failed: ${error.message}`);
  const counts = countByFormat(data.map((row) => ({ answerFormat: row.answer_format })));
  return availableGameIds(counts, course.disabled_games);
}

/**
 * Creates a player in a published course and returns their credentials. Only
 * the token hash is stored.
 *
 * @param nickname - Already normalised nickname (see `nicknameSchema`).
 * @throws {PlayError} 404 when the course is unknown or unpublished, 409 when the nickname is taken.
 */
export async function joinCourse(shareCode: string, nickname: string): Promise<JoinResponse> {
  const course = await getPublishedCourseByShareCode(shareCode);
  if (!course) throw new PlayError(404, COURSE_NOT_FOUND);

  const playerToken = generateSecretToken();
  const { data, error } = await getSupabaseAdmin()
    .from("players")
    .insert({ course_id: course.id, nickname, token_hash: hashToken(playerToken) })
    .select("id")
    .single();
  if (error) {
    if (error.code === UNIQUE_VIOLATION) throw new PlayError(409, NICKNAME_TAKEN);
    throw new Error(`Player creation failed: ${error.message}`);
  }
  return { playerId: data.id, playerToken, nickname, courseId: course.id };
}

/**
 * Checks a player id and token pair. An unknown id and a wrong token give
 * the same error so ids cannot be probed.
 *
 * @throws {PlayError} 401 when the credentials do not match a player.
 */
export async function authenticatePlayer(
  playerId: string,
  token: string,
): Promise<AuthenticatedPlayer> {
  const { data, error } = await getSupabaseAdmin()
    .from("players")
    .select("id, course_id, nickname, token_hash")
    .eq("id", playerId)
    .maybeSingle();
  if (error) throw new Error(`Player lookup failed: ${error.message}`);
  if (!data || !isPlayerTokenValid(token, data.token_hash)) throw new PlayError(401, BAD_PLAYER);
  return { id: data.id, courseId: data.course_id, nickname: data.nickname };
}

/**
 * Ids of the questions the player last answered wrong (`list_player_mistakes`).
 *
 * @throws If the query fails.
 */
async function listMistakeIds(playerId: string): Promise<Set<string>> {
  const { data, error } = await getSupabaseAdmin().rpc("list_player_mistakes", {
    p_player_id: playerId,
  });
  if (error) throw new Error(`Mistakes lookup failed: ${error.message}`);
  return new Set(data);
}

/**
 * Starts a run: picks the questions of the course for the game, records the
 * run and returns the questions without their answers. A review run
 * (`REVIEW_GAME_ID`) picks the questions the player last answered wrong,
 * easiest first, at most `QUESTIONS_PER_RUN`.
 *
 * @throws {PlayError} 404 when the course is no longer published, 409 when it
 *   has no question, the game is disabled or lacks compatible questions, or a review run has no mistake to replay.
 */
export async function startRun(
  player: AuthenticatedPlayer,
  gameId: RunGameId,
): Promise<StartRunResponse> {
  const db = getSupabaseAdmin();

  const { data: course, error: courseError } = await db
    .from("courses")
    .select("id, disabled_games")
    .eq("id", player.courseId)
    .eq("status", "published")
    .maybeSingle();
  if (courseError) throw new Error(`Course lookup failed: ${courseError.message}`);
  if (!course) throw new PlayError(404, COURSE_NOT_FOUND);

  const { data: rows, error: questionsError } = await db
    .from("questions")
    .select("*")
    .eq("course_id", player.courseId);
  if (questionsError) throw new Error(`Questions lookup failed: ${questionsError.message}`);

  const questions = rows.map(rowToQuestion);
  let selected;
  if (gameId === REVIEW_GAME_ID) {
    const mistakes = await listMistakeIds(player.id);
    const toReview = questions.filter((question) => mistakes.has(question.id));
    selected = orderByDifficulty(toReview).slice(0, QUESTIONS_PER_RUN);
    if (selected.length === 0) throw new PlayError(409, NO_MISTAKES);
  } else {
    if (!isGameAvailable(gameId, countByFormat(questions), course.disabled_games)) {
      throw new PlayError(409, questions.length === 0 ? NO_QUESTIONS : GAME_UNAVAILABLE);
    }
    selected = questionsForGame(gameId, questions);
    if (selected.length === 0) throw new PlayError(409, NO_QUESTIONS);
  }

  const { data: run, error: runError } = await db
    .from("runs")
    .insert({
      player_id: player.id,
      course_id: player.courseId,
      game_id: gameId,
      // The run's question list: record_answer refuses any other question.
      question_ids: selected.map((question) => question.id),
    })
    .select("id")
    .single();
  if (runError) throw new Error(`Run creation failed: ${runError.message}`);

  // toPublicQuestion is the only exit for questions: it drops the answer.
  return { runId: run.id, questions: selected.map(toPublicQuestion) };
}

/**
 * Grades and records an answer, then reveals the verdict. Everything is
 * decided here: correctness from the stored answer, points from the clamped
 * elapsed time, the run total and the leaderboard through `record_answer`.
 *
 * A typed answer is graded on the server like a choice and only accepted
 * where `answerKindRefusal` allows it.
 *
 * @throws {PlayError} 400 when the kind of answer is not accepted for this run or question, 404 when
 *   the run is not the player's or the question is not in its course or in the run's question list,
 *   409 when the question was already answered or the run is over.
 */
export async function submitAnswer(
  player: AuthenticatedPlayer,
  input: AnswerRequest,
): Promise<AnswerResult> {
  const db = getSupabaseAdmin();

  const { data: run, error: runError } = await db
    .from("runs")
    .select("id, player_id, course_id, game_id")
    .eq("id", input.runId)
    .maybeSingle();
  if (runError) throw new Error(`Run lookup failed: ${runError.message}`);
  // A run of another player looks like an unknown run.
  if (!run || run.player_id !== player.id) throw new PlayError(404, RUN_NOT_FOUND);

  const { data: question, error: questionError } = await db
    .from("questions")
    .select("*")
    .eq("id", input.questionId)
    .eq("course_id", run.course_id)
    .maybeSingle();
  if (questionError) throw new Error(`Question lookup failed: ${questionError.message}`);
  if (!question) throw new PlayError(404, QUESTION_NOT_FOUND);

  const refusal = answerKindRefusal(
    run.game_id,
    "typed" in input ? "typed" : "choice",
    question.answer_format,
  );
  if (refusal) throw new PlayError(400, refusal);

  const review = run.game_id === REVIEW_GAME_ID;
  let graded: Grade;
  // Choice that was picked, or that the typed text matches; `null` when none.
  let matchedIndex: number | null;
  let typedAnswer: string | null = null;
  if ("typed" in input) {
    typedAnswer = input.typed;
    // answerKindRefusal already let only number and word questions through.
    const format = typedGradingFormat(question.answer_format);
    if (!format) throw new PlayError(400, TYPED_FORMAT_REFUSED);
    ({ matchedIndex, ...graded } = gradeTypedAnswer(
      question,
      format,
      input.typed,
      input.elapsedMs,
    ));
  } else {
    graded = gradeAnswer(question, input.choiceIndex, input.elapsedMs);
    matchedIndex = input.choiceIndex;
  }
  // A review replays known questions: it teaches, it does not score.
  const grade = review ? { ...graded, points: 0 } : graded;

  const { data: runPoints, error: recordError } = await db.rpc("record_answer", {
    p_run_id: run.id,
    p_question_id: question.id,
    // A typed answer is stored as text, a choice as its index: the table checks exactly one is set.
    p_choice_index: typedAnswer === null ? matchedIndex : null,
    p_typed_answer: typedAnswer,
    p_is_correct: grade.correct,
    p_elapsed_ms: grade.elapsedMs,
    p_points: grade.points,
    // Survival ends after its last life; the other games are capped by the run's question list.
    p_max_wrong: run.game_id === "survival" ? SURVIVAL_LIVES : null,
  });
  if (recordError) {
    if (recordError.code === UNIQUE_VIOLATION) throw new PlayError(409, ALREADY_ANSWERED);
    if (recordError.message === DB_QUESTION_NOT_IN_RUN) {
      throw new PlayError(404, QUESTION_NOT_FOUND);
    }
    if (recordError.message === DB_RUN_OVER) throw new PlayError(409, RUN_FINISHED);
    throw new Error(`Answer recording failed: ${recordError.message}`);
  }

  return {
    correct: grade.correct,
    correctIndex: question.correct_index,
    explanation: question.explanation,
    choiceExplanation:
      matchedIndex === null ? "" : (question.choice_explanations[matchedIndex] ?? ""),
    lesson: await lessonOf(question.course_id, question.lesson_id),
    points: grade.points,
    runPoints,
  };
}

/**
 * The lesson of an answered question. A failed lookup only costs the link to
 * the lesson, never the verdict, so it is logged and ignored.
 */
async function lessonOf(courseId: string, lessonId: string | null): Promise<Lesson | null> {
  if (!lessonId) return null;
  try {
    return await getLesson(courseId, lessonId);
  } catch (error) {
    console.error("Lesson lookup failed", error);
    return null;
  }
}
