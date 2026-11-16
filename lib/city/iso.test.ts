import { describe, expect, it } from "vitest";

import {
  boxOutline,
  gridToScreen,
  pointInPolygon,
  screenToGrid,
  TILE_HEIGHT,
  TILE_WIDTH,
} from "./iso";

describe("isometric projection", () => {
  it("maps the grid origin to the screen origin", () => {
    expect(gridToScreen(0, 0)).toEqual({ x: 0, y: 0 });
  });

  it("moves right-down along x and left-down along y", () => {
    expect(gridToScreen(1, 0)).toEqual({
      x: TILE_WIDTH / 2,
      y: TILE_HEIGHT / 2,
    });
    expect(gridToScreen(0, 1)).toEqual({
      x: -TILE_WIDTH / 2,
      y: TILE_HEIGHT / 2,
    });
  });

  it("finds the tile under the center of every tile (round trip)", () => {
    for (let gx = 0; gx < 10; gx++) {
      for (let gy = 0; gy < 10; gy++) {
        const center = gridToScreen(gx + 0.5, gy + 0.5);
        expect(screenToGrid(center.x, center.y)).toEqual({ x: gx, y: gy });
      }
    }
  });

  it("returns negative cells for points outside the map", () => {
    const p = screenToGrid(0, -10);
    expect(p.x < 0 || p.y < 0).toBe(true);
  });
});

describe("pointInPolygon", () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];

  it("detects points inside and outside", () => {
    expect(pointInPolygon({ x: 5, y: 5 }, square)).toBe(true);
    expect(pointInPolygon({ x: 15, y: 5 }, square)).toBe(false);
  });

  it("includes the tall part of a building, above its base tile", () => {
    const outline = boxOutline(3, 3, 1, 1, 40);
    const top = gridToScreen(3.5, 3.5);
    expect(pointInPolygon({ x: top.x, y: top.y - 30 }, outline)).toBe(true);
    expect(pointInPolygon({ x: top.x, y: top.y - 80 }, outline)).toBe(false);
  });
});
