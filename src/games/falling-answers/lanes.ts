/** Placement of one answer in the falling play area. */
export interface Lane {
  /** Column of the play area, 0 (left) or 1 (right). */
  column: 0 | 1;
  /** Delay before the answer starts to fall, in milliseconds. */
  delayMs: number;
  /**
   * Row it rests on once landed, 0 on the ground: an answer landing in a
   * column already taken rests on top of the earlier one instead of covering it.
   */
  stack: number;
}

/** Hashes a string to a 32-bit seed (FNV-1a). */
function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Small deterministic random generator (mulberry32). */
function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Decides, for each choice, its column and its start delay. The falling order
 * is shuffled from `seed` so it is stable across renders but differs between
 * questions, and columns alternate so neighbours do not overlap.
 *
 * @param seed Stable value, such as the question id.
 * @param count Number of choices.
 * @param staggerMs Delay between two consecutive starts.
 * @returns One lane per choice, indexed like the choices.
 */
export function layoutChoices(seed: string, count: number, staggerMs: number): Lane[] {
  const random = mulberry32(hashSeed(seed));
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const lanes: Lane[] = new Array<Lane>(count);
  order.forEach((choice, position) => {
    lanes[choice] = {
      column: (position % 2) as 0 | 1,
      delayMs: position * staggerMs,
      stack: Math.floor(position / 2),
    };
  });
  return lanes;
}
