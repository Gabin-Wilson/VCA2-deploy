import { describe, expect, it } from "vitest";

import {
  clearPlayer,
  loadLevels,
  loadPlayer,
  parseStoredPlayer,
  saveLevels,
  savePlayer,
} from "./player-storage";
import type { PlayerStorage } from "./player-storage";

const player = { playerId: "p1", playerToken: "tok", nickname: "Zoé", courseId: "c1" };

function fakeStorage(): PlayerStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

describe("player storage", () => {
  it("round-trips a saved player and forgets it when cleared", () => {
    const storage = fakeStorage();
    savePlayer("ABC", player, storage);
    expect(loadPlayer("ABC", storage)).toEqual(player);
    expect(loadPlayer("OTHER", storage)).toBeNull();
    clearPlayer("ABC", storage);
    expect(loadPlayer("ABC", storage)).toBeNull();
  });

  it("rejects missing, malformed and incomplete values", () => {
    expect(parseStoredPlayer(null)).toBeNull();
    expect(parseStoredPlayer("not json")).toBeNull();
    expect(parseStoredPlayer(JSON.stringify({ playerId: "p1" }))).toBeNull();
  });

  it("tolerates unavailable storage", () => {
    expect(loadPlayer("ABC", null)).toBeNull();
    expect(() => savePlayer("ABC", player, null)).not.toThrow();
  });
});

describe("levels storage", () => {
  it("round-trips the chosen levels per course", () => {
    const storage = fakeStorage();
    saveLevels("ABC", [10, 0], storage);
    expect(loadLevels("ABC", storage)).toEqual([0, 10]);
    expect(loadLevels("OTHER", storage)).toBeNull();
  });

  it("ignores a malformed or empty value", () => {
    const storage = fakeStorage();
    storage.setItem("vca2:levels-v2:ABC", "[]");
    expect(loadLevels("ABC", storage)).toBeNull();
    storage.setItem("vca2:levels-v2:ABC", "oops");
    expect(loadLevels("ABC", storage)).toBeNull();
  });
});
