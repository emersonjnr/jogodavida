import { describe, expect, it } from "vitest";

import { footprintOf } from "@/config/buildings";

import { bonusExtras } from "./bonus";

describe("bonusExtras", () => {
  it("places each bonus on free ground without overlapping anything", () => {
    const layout = {
      size: 10,
      buildings: [{ id: "a", type: "garden", x: 5, y: 5, level: 1 }],
    };
    const seedling = { id: "s", type: "seedling", x: 4, y: 4, level: 1 };
    const result = bonusExtras(
      ["plaza", "park", "statue"],
      layout,
      [seedling],
      footprintOf,
    );
    expect(result.map((b) => b.type)).toEqual(["plaza", "park", "statue"]);
    const cells = new Set<string>();
    for (const b of [...layout.buildings, seedling, ...result]) {
      const fp = footprintOf(b.type);
      for (let x = b.x; x < b.x + fp.w; x++)
        for (let y = b.y; y < b.y + fp.h; y++) {
          expect(cells.has(`${x},${y}`)).toBe(false);
          cells.add(`${x},${y}`);
        }
    }
  });

  it("returns nothing without bonuses", () => {
    expect(
      bonusExtras([], { size: 10, buildings: [] }, [], footprintOf),
    ).toEqual([]);
  });
});
