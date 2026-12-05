"use client";

import { useCallback, useEffect, useState } from "react";

import { DIFFICULTY_LEVELS } from "@/lib/config/generation";
import type { Difficulty } from "@/lib/game/types";
import { loadLevels, saveLevels } from "@/lib/play/player-storage";

/**
 * Difficulty levels the student plays in a course, kept in `localStorage` so
 * the course page and the game page agree. `undefined` until read from the
 * browser; every level when the student never chose.
 */
export function useLevels(
  shareCode: string,
): [Difficulty[] | undefined, (levels: Difficulty[]) => void] {
  const [levels, setLevels] = useState<Difficulty[] | undefined>(undefined);

  useEffect(() => {
    // Storage only exists in the browser, so the first read has to happen after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLevels(loadLevels(shareCode) ?? [...DIFFICULTY_LEVELS]);
  }, [shareCode]);

  const choose = useCallback(
    (next: Difficulty[]) => {
      saveLevels(shareCode, next);
      setLevels(next);
    },
    [shareCode],
  );

  return [levels, choose];
}
