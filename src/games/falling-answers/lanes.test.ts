import { describe, expect, it } from "vitest";

import { layoutChoices } from "./lanes";

describe("layoutChoices", () => {
  it("is deterministic for a given seed", () => {
    expect(layoutChoices("q1", 4, 1000)).toEqual(layoutChoices("q1", 4, 1000));
  });

  it("gives every choice a distinct stagger step and alternating columns", () => {
    const lanes = layoutChoices("q2", 4, 1000);
    expect(lanes.map((l) => l.delayMs).sort((a, b) => a - b)).toEqual([0, 1000, 2000, 3000]);
    expect(lanes.filter((l) => l.column === 0)).toHaveLength(2);
    // The two answers of a column rest one on the other, the first on the ground.
    for (const column of [0, 1]) {
      const inColumn = lanes
        .filter((l) => l.column === column)
        .sort((a, b) => a.delayMs - b.delayMs);
      expect(inColumn.map((l) => l.stack)).toEqual([0, 1]);
    }
  });

  it("varies the order between seeds", () => {
    const orders = new Set(
      ["a", "b", "c", "d", "e", "f"].map((s) =>
        layoutChoices(s, 4, 1)
          .map((l) => l.delayMs)
          .join(","),
      ),
    );
    expect(orders.size).toBeGreaterThan(1);
  });
});
