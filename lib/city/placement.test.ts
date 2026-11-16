import { describe, expect, it } from "vitest";

import { buildingAt, canPlace, type FootprintOf } from "./placement";
import type { CityLayout } from "./types";

const footprints: FootprintOf = (type) =>
  type === "big" ? { w: 2, h: 2 } : { w: 1, h: 1 };

const layout: CityLayout = {
  size: 10,
  buildings: [{ id: "a", type: "big", x: 2, y: 2, level: 1 }],
};

describe("canPlace", () => {
  it("accepts a free spot inside the map", () => {
    expect(canPlace(layout, footprints, "small", 0, 0)).toEqual({ ok: true });
  });

  it("rejects spots outside the map, including a big building hanging off the edge", () => {
    expect(canPlace(layout, footprints, "small", -1, 0)).toEqual({
      ok: false,
      reason: "out_of_bounds",
    });
    expect(canPlace(layout, footprints, "small", 10, 0)).toEqual({
      ok: false,
      reason: "out_of_bounds",
    });
    expect(canPlace(layout, footprints, "big", 9, 0)).toEqual({
      ok: false,
      reason: "out_of_bounds",
    });
  });

  it("rejects non-integer cells", () => {
    expect(canPlace(layout, footprints, "small", 1.5, 0).ok).toBe(false);
  });

  it("rejects any overlap with the 2x2 building", () => {
    expect(canPlace(layout, footprints, "small", 3, 3)).toEqual({
      ok: false,
      reason: "overlap",
    });
    expect(canPlace(layout, footprints, "big", 1, 1)).toEqual({
      ok: false,
      reason: "overlap",
    });
  });

  it("allows touching edges without overlapping", () => {
    expect(canPlace(layout, footprints, "small", 4, 2)).toEqual({ ok: true });
  });

  it("ignores the building being moved", () => {
    expect(canPlace(layout, footprints, "big", 3, 3, "a")).toEqual({
      ok: true,
    });
  });
});

describe("buildingAt", () => {
  it("finds a building by any of its cells", () => {
    expect(buildingAt(layout, footprints, 3, 3)?.id).toBe("a");
    expect(buildingAt(layout, footprints, 4, 4)).toBeUndefined();
  });
});
