import "server-only";

import {
  ARROW_WORDS_MAX_SIZE,
  ARROW_WORDS_MAX_WORDS,
  type GameId,
  QUESTIONS_PER_RUN,
  RETRY_GAME_IDS,
  REVIEW_GAME_ID,
  type RunGameId,
} from "@/lib/config/game";
import { MISSING_FUNCTION_RETRY_MS } from "@/lib/config/play";
import { rowToQuestion } from "@/lib/courses/mappers";
import { availableGameIds, countByFormat, isGameAvailable } from "@/lib/game/availability";
import { orderByDifficulty, questionsForGame, toPublicQuestion } from "@/lib/game/progression";
import { buildCrossword, type CrosswordLayout } from "@/lib/game/crossword";
import { parseGameSpeed } from "@/lib/game/timing";
import { rowToLesson } from "@/lib/lessons/mappers";
import { getLesson } from "@/lib/lessons/service";
import type { Difficulty } from "@/lib/game/types";
import type { Lesson } from "@/lib/lessons/types";
import { generateSecretToken, hashToken, normalizeShareCode } from "@/lib/security/tokens";
import { isMissingFunctionError } from "@/lib/supabase/missing-schema";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { CourseRow, SubmitChoiceAnswerOutcome } from "@/lib/supabase/types";

import { isPlayerTokenValid } from "./auth";
import type { AnswerResult, JoinResponse, StartRunResponse } from "./client-types";
import { PlayError, type PlayErrorStatus } from "./errors";
import {
  answerKindRefusal,
  CHOICE_NOT_ALLOWED,
  CHOICE_RUN_GAMES,
  clampElapsed,
  type Grade,
  gradeAnswer,
  gradeTimeout,
  gradeTypedAnswer,
  rightAnswerPointsByDifficulty,
  typedGradingFormat,
} from "./grading";
import type { AnswerRequest, AttemptRequest } from "./schemas";

/** Postgres error code of a unique violation. */
const UNIQUE_VIOLATION = "23505";

/** When `submit_choice_answer` was last found missing, or null. */
let choiceFunctionMissingSince: number | null = null;

const COURSE_NOT_FOUND = "Cours introuvable";
const RUN_FINISHED = "Cette partie est terminée, lance-en une nouvelle";
/** Error messages raised by `record_answer` (see the migration). */
const DB_QUESTION_NOT_IN_RUN = "question_not_in_run";
const DB_RUN_OVER = "run_over";
const NICKNAME_TAKEN = "Ce pseudo est déjà pris dans ce cours";
const BAD_PLAYER = "Joueur non reconnu, rejoins le cours à nouveau";
const NO_QUESTIONS = "Ce cours ne contient pas encore de questions";
const GAME_UNAVAILABLE = "Ce jeu n'est pas disponible pour ce cours";
const TOO_FEW_AT_LEVEL =
  "Pas assez de questions de ce niveau pour ce jeu. Choisis d'autres niveaux sur la page du cours.";
const NO_MISTAKES = "Aucune erreur à revoir pour l'instant. Joue une partie, puis reviens ici !";
const RUN_NOT_FOUND = "Partie introuvable";
const QUESTION_NOT_FOUND = "Question introuvable";
const TYPED_FORMAT_REFUSED = "Cette question ne peut pas être répondue en tapant";
const ALREADY_ANSWERED = "Question déjà répondue";
const RETRY_NOT_ALLOWED = "Ce jeu n'accepte qu'une réponse par question";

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
 * `difficulties` keeps only the questions of those levels (the student's
 * choice, ADR 0015); a review ignores it and replays every mistake.
 *
 * @throws {PlayError} 404 when the course is no longer published, 409 when it
 *   has no question, the game is disabled or lacks compatible questions, or a review run has no mistake to replay.
 */
export async function startRun(
  player: AuthenticatedPlayer,
  gameId: RunGameId,
  difficulties?: readonly Difficulty[],
): Promise<StartRunResponse> {
  const db = getSupabaseAdmin();

  // Every column: game_speed is missing until migration 20261207110000, and naming it would fail.
  const { data: course, error: courseError } = await db
    .from("courses")
    .select("*")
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
  let crossword: CrosswordLayout | undefined;
  if (gameId === REVIEW_GAME_ID) {
    const mistakes = await listMistakeIds(player.id);
    const toReview = questions.filter((question) => mistakes.has(question.id));
    selected = orderByDifficulty(toReview).slice(0, QUESTIONS_PER_RUN);
    if (selected.length === 0) throw new PlayError(409, NO_MISTAKES);
  } else {
    if (!isGameAvailable(gameId, countByFormat(questions), course.disabled_games)) {
      throw new PlayError(409, questions.length === 0 ? NO_QUESTIONS : GAME_UNAVAILABLE);
    }
    const pool = difficulties
      ? questions.filter((question) => difficulties.includes(question.difficulty))
      : questions;
    // The course offers the game, but the chosen levels may not feed it.
    if (!isGameAvailable(gameId, countByFormat(pool), [])) {
      throw new PlayError(409, TOO_FEW_AT_LEVEL);
    }
    selected = questionsForGame(gameId, pool);
    if (gameId === "arrow-words") {
      // The grid needs the answers, so it is laid out here; only the positions leave the server.
      crossword = buildCrossword(
        selected.map((question) => ({
          questionId: question.id,
          answer: question.choices[question.correctIndex] ?? "",
        })),
        { maxWords: ARROW_WORDS_MAX_WORDS, maxSize: ARROW_WORDS_MAX_SIZE },
      );
      const byId = new Map(selected.map((question) => [question.id, question]));
      selected = crossword.entries.map((entry) => byId.get(entry.questionId)!);
    }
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
  return {
    runId: run.id,
    questions: selected.map(toPublicQuestion),
    speed: parseGameSpeed(course.game_speed),
    ...(crossword ? { crossword } : {}),
  };
}

/**
 * Step-by-step version of `submitAnswer`: lookups in parallel, then the
 * recording and the lesson. Used for typed answers, whose grading stays in
 * TypeScript, and as a fallback while the database lacks `submit_choice_answer`.
 *
 * With `onlyIfRight` (an attempt, ADR 0020), a wrong answer stops before the
 * recording and resolves with `null`: nothing is stored or revealed.
 */
async function submitAnswerInSteps(input: AnswerRequest): Promise<AnswerResult>;
async function submitAnswerInSteps(
  input: AttemptRequest,
  onlyIfRight: true,
): Promise<AnswerResult | null>;
async function submitAnswerInSteps(
  input: AnswerRequest,
  onlyIfRight = false,
): Promise<AnswerResult | null> {
  const db = getSupabaseAdmin();

  // One round trip for the three lookups: none needs another's result.
  const [player, runLookup, questionLookup] = await Promise.all([
    authenticatePlayer(input.playerId, input.playerToken),
    db
      .from("runs")
      .select("id, player_id, course_id, game_id, question_ids")
      .eq("id", input.runId)
      .maybeSingle(),
    db.from("questions").select("*").eq("id", input.questionId).maybeSingle(),
  ]);

  const { data: run, error: runError } = runLookup;
  if (runError) throw new Error(`Run lookup failed: ${runError.message}`);
  // A run of another player looks like an unknown run.
  if (!run || run.player_id !== player.id) throw new PlayError(404, RUN_NOT_FOUND);

  const { data: question, error: questionError } = questionLookup;
  if (questionError) throw new Error(`Question lookup failed: ${questionError.message}`);
  // A question of another course looks like an unknown question.
  if (!question || question.course_id !== run.course_id) {
    throw new PlayError(404, QUESTION_NOT_FOUND);
  }
  if (onlyIfRight) {
    // Retries are a rule of some games only; and a wrong try records nothing, so the
    // run's question list is checked here rather than by `record_answer`.
    if (!RETRY_GAME_IDS.includes(run.game_id as GameId)) {
      throw new PlayError(400, RETRY_NOT_ALLOWED);
    }
    if (!run.question_ids.includes(question.id)) throw new PlayError(404, QUESTION_NOT_FOUND);
  }

  const refusal = answerKindRefusal(
    run.game_id,
    "typed" in input ? "typed" : "timedOut" in input ? "timeout" : "choice",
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
  } else if ("timedOut" in input) {
    // Time ran out: recorded as a miss with neither a choice nor a text, then revealed.
    graded = gradeTimeout(input.elapsedMs);
    matchedIndex = null;
  } else {
    graded = gradeAnswer(question, input.choiceIndex, input.elapsedMs);
    matchedIndex = input.choiceIndex;
  }
  // A review replays known questions: it teaches, it does not score.
  const grade = review ? { ...graded, points: 0 } : graded;
  // A wrong attempt is dropped here: no recording, no answer in the response.
  if (onlyIfRight && !grade.correct) return null;

  // The lesson does not depend on the recording: both requests go out together.
  const [{ data: runPoints, error: recordError }, lesson] = await Promise.all([
    db.rpc("record_answer", {
      p_run_id: run.id,
      p_question_id: question.id,
      // A typed answer is stored as text, a choice as its index: the table checks exactly one is set.
      p_choice_index: typedAnswer === null ? matchedIndex : null,
      p_typed_answer: typedAnswer,
      p_is_correct: grade.correct,
      p_elapsed_ms: grade.elapsedMs,
      p_points: grade.points,
      // No game ends on lives: every run is capped by its question list.
      p_max_wrong: null,
    }),
    lessonOf(question.course_id, question.lesson_id),
  ]);
  if (recordError) throw recordingError(recordError);

  return {
    correct: grade.correct,
    correctIndex: question.correct_index,
    explanation: question.explanation,
    choiceExplanation:
      matchedIndex === null ? "" : (question.choice_explanations[matchedIndex] ?? ""),
    lesson,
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

/**
 * Grades and records an answer, then reveals the verdict. Everything is
 * decided here: correctness from the stored answer, points from the clamped
 * elapsed time, the run total and the leaderboard through `record_answer`.
 *
 * A typed answer is graded on the server like a choice and only accepted
 * where `answerKindRefusal` allows it.
 *
 * The player is authenticated here too. Each database call is a network round
 * trip: a choice or a timeout goes through one call, `submit_choice_answer`
 * (ADR 0014); a typed answer through `submitAnswerInSteps`. Nothing reaches the
 * response before every check has passed.
 *
 * @throws {PlayError} 401 when the player token is wrong, 400 when the kind of answer is not accepted for this run or question, 404 when
 *   the run is not the player's or the question is not in its course or in the run's question list,
 *   409 when the question was already answered or the run is over.
 */
export async function submitAnswer(input: AnswerRequest): Promise<AnswerResult> {
  if ("typed" in input) return submitAnswerInSteps(input);
  if (
    choiceFunctionMissingSince !== null &&
    Date.now() - choiceFunctionMissingSince < MISSING_FUNCTION_RETRY_MS
  ) {
    return submitAnswerInSteps(input);
  }

  const choiceIndex = "timedOut" in input ? null : input.choiceIndex;
  const elapsedMs = clampElapsed(input.elapsedMs);
  const { data, error } = await getSupabaseAdmin().rpc("submit_choice_answer", {
    p_run_id: input.runId,
    p_player_id: input.playerId,
    p_token_hash: hashToken(input.playerToken),
    p_question_id: input.questionId,
    p_choice_index: choiceIndex,
    p_elapsed_ms: elapsedMs,
    // The scoring rules stay here: the database only picks the question's difficulty.
    p_points_by_level: rightAnswerPointsByDifficulty(elapsedMs),
    p_choice_games: [...CHOICE_RUN_GAMES],
    // No game ends on lives any more (Survie was removed), but the function still
    // takes a limited game: name none, so every run is capped by its question list.
    p_limited_game: "",
    p_max_wrong: 0,
  });
  if (error) {
    // Database not migrated yet: answer the slower way rather than fail.
    if (isMissingFunctionError(error)) {
      choiceFunctionMissingSince = Date.now();
      return submitAnswerInSteps(input);
    }
    throw recordingError(error);
  }
  if ("error" in data) throw new PlayError(...SUBMIT_REFUSALS[data.error]);

  return {
    correct: data.correct,
    correctIndex: data.correct_index,
    explanation: data.explanation,
    choiceExplanation: data.choice_explanation,
    lesson: data.lesson ? rowToLesson(data.lesson) : null,
    points: data.points,
    runPoints: data.run_points,
  };
}

/**
 * Tries a typed answer in a game of `RETRY_GAME_IDS` (ADR 0020): a right
 * answer is graded and recorded exactly like `submitAnswer` and its verdict
 * revealed; a wrong one resolves with `null`, records nothing and reveals
 * nothing, so the student can try again.
 *
 * @throws {PlayError} 401 when the player token is wrong, 400 when the game
 *   allows no retry or the question cannot be typed, 404 when the run or the
 *   question is unknown or not in the run, 409 when the question was already
 *   answered or the run is over.
 */
export function tryTypedAnswer(input: AttemptRequest): Promise<AnswerResult | null> {
  return submitAnswerInSteps(input, true);
}

/** HTTP status and message of each refusal code of `submit_choice_answer`. */
const SUBMIT_REFUSALS: Record<
  Extract<SubmitChoiceAnswerOutcome, { error: string }>["error"],
  [PlayErrorStatus, string]
> = {
  bad_player: [401, BAD_PLAYER],
  run_not_found: [404, RUN_NOT_FOUND],
  question_not_found: [404, QUESTION_NOT_FOUND],
  choice_not_allowed: [400, CHOICE_NOT_ALLOWED],
};

/** Turns an error raised while recording (`record_answer`) into the response the student gets. */
function recordingError(error: { code: string; message: string }): Error {
  if (error.code === UNIQUE_VIOLATION) return new PlayError(409, ALREADY_ANSWERED);
  if (error.message === DB_QUESTION_NOT_IN_RUN) return new PlayError(404, QUESTION_NOT_FOUND);
  if (error.message === DB_RUN_OVER) return new PlayError(409, RUN_FINISHED);
  return new Error(`Answer recording failed: ${error.message}`);
}
