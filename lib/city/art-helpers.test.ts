import { describe, expect, it } from "vitest";

import { mix, shade } from "./color";
import { hashString, seeded } from "./hash";
import { linksKey, roadLinks } from "./roads";
import type { CityLayout } from "./types";

describe("color helpers", () => {
  it("darkens, lightens and clamps", () => {
    expect(shade(0x808080, 0.5)).toBe(0x404040);
    expect(shade(0xf0f0f0, 2)).toBe(0xffffff);
  });

  it("mixes two colors", () => {
    expect(mix(0x000000, 0xffffff, 0)).toBe(0x000000);
    expect(mix(0x000000, 0xffffff, 1)).toBe(0xffffff);
    expect(mix(0x000000, 0xff0000, 0.5)).toBe(0x800000);
  });
});

describe("stable randomness", () => {
  it("returns the same hash for the same text", () => {
    expect(hashString("casa-1")).toBe(hashString("casa-1"));
    expect(hashString("casa-1")).not.toBe(hashString("casa-2"));
  });

  it("repeats the same sequence for the same seed, always between 0 and 1", () => {
    const a = seeded(42);
    const b = seeded(42);
    for (let i = 0; i < 50; i++) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("roadLinks", () => {
  const layout: CityLayout = {
    size: 10,
    buildings: [
      { id: "r1", type: "road", x: 5, y: 5, level: 1 },
      { id: "r2", type: "road", x: 6, y: 5, level: 1 },
      { id: "r3", type: "road", x: 5, y: 4, level: 1 },
      { id: "h", type: "house", x: 4, y: 5, level: 1 },
    ],
  };
  const isRoad = (type: string) => type === "road";

  it("connects only to neighboring roads", () => {
    const links = roadLinks(layout, 5, 5, isRoad);
    expect(links).toEqual({
      xMinus: false,
      xPlus: true,
      yMinus: true,
      yPlus: false,
    });
    expect(linksKey(links)).toBe("0110");
  });
});
