import { describe, expect, it } from "vitest";

import { addBuilding, moveBuilding, removeBuilding, setLevel } from "./actions";
import { buildingHeight, clampLevel, MAX_LEVEL, MIN_LEVEL } from "./levels";
import type { FootprintOf } from "./placement";
import type { CityLayout } from "./types";

const footprints: FootprintOf = () => ({ w: 1, h: 1 });
const empty: CityLayout = { size: 5, buildings: [] };

describe("city actions", () => {
  it("adds a building without mutating the previous layout", () => {
    const result = addBuilding(empty, footprints, {
      id: "a",
      type: "house",
      x: 1,
      y: 1,
      level: 1,
    });
    expect(result.ok).toBe(true);
    expect(empty.buildings).toHaveLength(0);
    if (result.ok) expect(result.layout.buildings).toHaveLength(1);
  });

  it("refuses to add on an occupied cell", () => {
    const first = addBuilding(empty, footprints, {
      id: "a",
      type: "house",
      x: 1,
      y: 1,
      level: 1,
    });
    if (!first.ok) throw new Error("setup failed");
    const second = addBuilding(first.layout, footprints, {
      id: "b",
      type: "house",
      x: 1,
      y: 1,
      level: 1,
    });
    expect(second).toEqual({ ok: false, reason: "overlap" });
  });

  it("moves, changes level and removes", () => {
    const start: CityLayout = {
      size: 5,
      buildings: [{ id: "a", type: "house", x: 0, y: 0, level: 1 }],
    };

    const moved = moveBuilding(start, footprints, "a", 4, 4);
    expect(moved.ok && moved.layout.buildings[0]).toMatchObject({ x: 4, y: 4 });

    const leveled = setLevel(start, "a", 99);
    expect(leveled.ok && leveled.layout.buildings[0]?.level).toBe(MAX_LEVEL);

    const removed = removeBuilding(start, "a");
    expect(removed.ok && removed.layout.buildings).toEqual([]);
  });

  it("reports unknown ids", () => {
    expect(moveBuilding(empty, footprints, "nope", 0, 0)).toEqual({
      ok: false,
      reason: "not_found",
    });
    expect(removeBuilding(empty, "nope")).toEqual({
      ok: false,
      reason: "not_found",
    });
  });
});

describe("levels", () => {
  it("keeps levels between 1 and 5", () => {
    expect(clampLevel(0)).toBe(MIN_LEVEL);
    expect(clampLevel(7)).toBe(MAX_LEVEL);
    expect(clampLevel(Number.NaN)).toBe(MIN_LEVEL);
    expect(clampLevel(2.6)).toBe(3);
  });

  it("makes higher levels taller", () => {
    expect(buildingHeight(20, 5)).toBeGreaterThan(buildingHeight(20, 1));
    expect(buildingHeight(20, 1)).toBe(20);
  });
});
