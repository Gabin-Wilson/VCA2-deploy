import { z } from "zod";

import { LEVELS_STORAGE_KEY_PREFIX, PLAYER_STORAGE_KEY_PREFIX } from "@/lib/config/play";
import { difficultyListSchema } from "@/lib/game/difficulties";
import type { Difficulty } from "@/lib/game/types";

import type { JoinResponse } from "./client-types";

/** The slice of the Web Storage API these helpers need; lets tests inject a fake. */
export type PlayerStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const storedPlayerSchema = z.object({
  playerId: z.string().min(1),
  playerToken: z.string().min(1),
  nickname: z.string().min(1),
  courseId: z.string().min(1),
});

/** Storage key of the player identity for one course. */
export function playerStorageKey(shareCode: string): string {
  return `${PLAYER_STORAGE_KEY_PREFIX}${shareCode}`;
}

/**
 * Parses a raw stored value into a player identity.
 * @returns the identity, or `null` when the value is missing or malformed.
 */
export function parseStoredPlayer(raw: string | null): JoinResponse | null {
  if (!raw) return null;
  try {
    const parsed = storedPlayerSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Browser storage, or `null` when it is unavailable (private mode, SSR). */
function defaultStorage(): PlayerStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Reads the player identity saved for a course, or `null` when there is none. */
export function loadPlayer(
  shareCode: string,
  storage: PlayerStorage | null = defaultStorage(),
): JoinResponse | null {
  try {
    return parseStoredPlayer(storage?.getItem(playerStorageKey(shareCode)) ?? null);
  } catch {
    return null;
  }
}

/** Saves the player identity for a course. Failures (storage full or blocked) are ignored. */
export function savePlayer(
  shareCode: string,
  player: JoinResponse,
  storage: PlayerStorage | null = defaultStorage(),
): void {
  try {
    storage?.setItem(playerStorageKey(shareCode), JSON.stringify(player));
  } catch {
    // The player can still play this session; they will just have to rejoin later.
  }
}

/** Forgets the player identity saved for a course. */
export function clearPlayer(
  shareCode: string,
  storage: PlayerStorage | null = defaultStorage(),
): void {
  try {
    storage?.removeItem(playerStorageKey(shareCode));
  } catch {
    // Nothing to clear if storage is blocked.
  }
}

/**
 * Reads the difficulty levels a student picked for a course.
 * @returns the levels, or `null` when none were saved or the value is malformed.
 */
export function loadLevels(
  shareCode: string,
  storage: PlayerStorage | null = defaultStorage(),
): Difficulty[] | null {
  try {
    const raw = storage?.getItem(`${LEVELS_STORAGE_KEY_PREFIX}${shareCode}`);
    if (!raw) return null;
    const parsed = difficultyListSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Saves the difficulty levels a student picked for a course. Failures are ignored. */
export function saveLevels(
  shareCode: string,
  levels: readonly Difficulty[],
  storage: PlayerStorage | null = defaultStorage(),
): void {
  try {
    storage?.setItem(`${LEVELS_STORAGE_KEY_PREFIX}${shareCode}`, JSON.stringify(levels));
  } catch {
    // The choice still applies to this visit.
  }
}
