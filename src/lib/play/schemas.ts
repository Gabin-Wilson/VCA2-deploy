import { z } from "zod";

import { SHARE_CODE_LENGTH } from "@/lib/config/access";
import { GAME_IDS, REVIEW_GAME_ID } from "@/lib/config/game";
import {
  NICKNAME_MAX_LENGTH,
  NICKNAME_MIN_LENGTH,
  PLAYER_TOKEN_MAX_LENGTH,
} from "@/lib/config/play";
import { difficultyListSchema } from "@/lib/game/difficulties";
import { normalizeShareCode } from "@/lib/security/tokens";
import {
  choiceSubmissionSchema,
  timedOutSubmissionSchema,
  typedSubmissionSchema,
} from "@/lib/game/types";

/**
 * Request fields whose validation message is written for the student and can
 * be shown as is. Any other failure is reported as a generic bad request.
 */
export const USER_FACING_FIELDS: readonly string[] = ["shareCode", "nickname"];

/**
 * Control characters (tabs and newlines included) and invisible format
 * characters (zero-width, bidi overrides) have no place in a nickname: they
 * allow look-alike names or text that reads reversed on the leaderboard.
 */
const FORBIDDEN_CHARS = /[\p{Cc}\p{Cf}]/u;

const uuidField = z.uuid({ error: "Identifiant invalide" });

const playerTokenField = z
  .string({ error: "Jeton invalide" })
  .min(1, "Jeton invalide")
  .max(PLAYER_TOKEN_MAX_LENGTH, "Jeton invalide");

/**
 * A nickname as typed by a student: control and format characters rejected, outer
 * whitespace trimmed, inner whitespace runs collapsed to one space, then the
 * length checked in characters (code points, like the database check).
 */
export const nicknameSchema = z
  .string({ error: "Pseudo invalide" })
  .refine((value) => !FORBIDDEN_CHARS.test(value), "Le pseudo contient des caractères interdits")
  .transform((value) => value.replace(/\s+/g, " ").trim())
  .refine(
    (value) => Array.from(value).length >= NICKNAME_MIN_LENGTH,
    "Le pseudo ne peut pas être vide",
  )
  .refine(
    (value) => Array.from(value).length <= NICKNAME_MAX_LENGTH,
    `Le pseudo ne peut pas dépasser ${NICKNAME_MAX_LENGTH} caractères`,
  );

/** Body of `POST /api/play/join`. The share code is returned normalised. */
export const joinRequestSchema = z.object({
  shareCode: z
    .string({ error: "Code du cours invalide" })
    .transform(normalizeShareCode)
    .refine(
      (code) => code.length >= 1 && code.length <= SHARE_CODE_LENGTH,
      "Code du cours invalide",
    ),
  nickname: nicknameSchema,
});

/** Body of `POST /api/play/runs`. */
export const startRunRequestSchema = z.object({
  playerId: uuidField,
  playerToken: playerTokenField,
  gameId: z.enum([...GAME_IDS, REVIEW_GAME_ID], { error: "Jeu inconnu" }),
  /** Difficulty levels to play; every level when omitted. Ignored by a review. */
  difficulties: difficultyListSchema.optional(),
});

const answerIdentity = {
  runId: uuidField,
  playerId: uuidField,
  playerToken: playerTokenField,
  // Narrower than the shared schema: the column is a uuid, a free string would reach the database.
  questionId: uuidField,
};

/**
 * Body of `POST /api/play/answer`: the shared submission (a choice, a typed
 * text or a timeout, exactly one) plus identity and run.
 */
export const answerRequestSchema = z.union([
  choiceSubmissionSchema.extend(answerIdentity),
  typedSubmissionSchema.extend(answerIdentity),
  timedOutSubmissionSchema.extend(answerIdentity),
]);

/** Body of `POST /api/play/attempt`: a typed answer to try, plus identity and run (ADR 0020). */
export const attemptRequestSchema = typedSubmissionSchema.extend(answerIdentity);

/** A validated join request. */
export type JoinRequest = z.output<typeof joinRequestSchema>;
/** A validated start-run request. */
export type StartRunRequest = z.output<typeof startRunRequestSchema>;
/** A validated answer request. */
export type AnswerRequest = z.output<typeof answerRequestSchema>;
/** A validated attempt request. */
export type AttemptRequest = z.output<typeof attemptRequestSchema>;
