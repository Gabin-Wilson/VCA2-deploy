"use client";

import { useCallback, useEffect, useState } from "react";

import type { JoinResponse } from "@/lib/play/client-types";
import { clearPlayer, loadPlayer, savePlayer } from "@/lib/play/player-storage";

/** State of the stored player identity: `undefined` until read from the browser. */
export interface UsePlayer {
  /** `undefined` while loading, `null` when nobody joined yet. */
  player: JoinResponse | null | undefined;
  /** Saves a freshly joined identity. */
  save(player: JoinResponse): void;
  /** Forgets the identity (change of nickname, or the server rejected it). */
  clear(): void;
}

/**
 * Reads the player identity of a course from `localStorage` after mount (it is
 * not available during server rendering) and keeps it in sync with the storage.
 */
export function usePlayer(shareCode: string): UsePlayer {
  const [player, setPlayer] = useState<JoinResponse | null | undefined>(undefined);

  useEffect(() => {
    // Storage only exists in the browser, so the first read has to happen after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlayer(loadPlayer(shareCode));
  }, [shareCode]);

  const save = useCallback(
    (next: JoinResponse) => {
      savePlayer(shareCode, next);
      setPlayer(next);
    },
    [shareCode],
  );

  const clear = useCallback(() => {
    clearPlayer(shareCode);
    setPlayer(null);
  }, [shareCode]);

  return { player, save, clear };
}
