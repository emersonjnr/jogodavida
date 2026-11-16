import { describe, expect, it } from "vitest";

import { CROPS, OFFICE_STYLES } from "@/lib/market-data/classify";
import {
  publicCity,
  publicStage,
} from "@/supabase/functions/_shared/public-city.ts";

describe("publicStage", () => {
  it("grows with the share of the portfolio, not with money", () => {
    expect([0, 0.05, 0.07, 0.2, 0.3, 0.9].map(publicStage)).toEqual([
      1, 1, 2, 3, 4, 5,
    ]);
  });
});

describe("publicCity", () => {
  const buildings = [
    { type: "garden", x: 1, y: 1, level: 1, positionId: "a" },
    { type: "house", x: 4, y: 1, level: 1, positionId: "b" },
    { type: "tree", x: 0, y: 0, level: 1, positionId: null },
  ];

  it("same split looks the same whatever the amount, and hides tickers", () => {
    const small = new Map([
      ["a", { value: 75, variety: "corn" }],
      ["b", { value: 25, variety: "MXRF11" }],
    ]);
    const big = new Map([
      ["a", { value: 750_000, variety: "corn" }],
      ["b", { value: 250_000, variety: "MXRF11" }],
    ]);
    const city = publicCity(buildings, small);
    expect(city).toEqual(publicCity(buildings, big));
    expect(city).toEqual([
      { type: "garden", x: 1, y: 1, level: 5, variety: "corn" },
      { type: "house", x: 4, y: 1, level: 4 },
      { type: "tree", x: 0, y: 0, level: 1 },
    ]);
    expect(JSON.stringify(city)).not.toMatch(/MXRF|750|value|quantity/);
  });

  it("keeps every cosmetic variety the art knows", () => {
    for (const variety of [...CROPS, ...OFFICE_STYLES]) {
      const [garden] = publicCity(
        [buildings[0]!],
        new Map([["a", { value: 1, variety }]]),
      );
      expect(garden?.variety).toBe(variety);
    }
  });
});
