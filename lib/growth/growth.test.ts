import { describe, expect, it } from "vitest";

import { MAX_GROWTH_LEVEL } from "@/config/growth";

import {
  artStage,
  densityForQuantity,
  levelForValue,
  progressToNextLevel,
  seedlingCount,
} from "./growth";

describe("levelForValue", () => {
  it("has no building for empty or negative positions", () => {
    expect(levelForValue(0)).toBe(0);
    expect(levelForValue(-50)).toBe(0);
    expect(levelForValue(Number.NaN)).toBe(0);
  });

  it("lets a R$ 100/month investor level up in the first months", () => {
    expect(levelForValue(100)).toBe(2);
    expect(levelForValue(200)).toBe(2);
    expect(levelForValue(300)).toBe(3);
    expect(levelForValue(600)).toBe(4);
  });

  it("caps at the max level", () => {
    expect(levelForValue(10_000_000)).toBe(MAX_GROWTH_LEVEL);
  });

  it("goes down when the position loses value (regressão)", () => {
    expect(levelForValue(1_200)).toBeGreaterThan(levelForValue(900));
  });
});

describe("progressToNextLevel", () => {
  it("measures how far the position is inside its band", () => {
    expect(progressToNextLevel(175)).toBeCloseTo(0.5);
    expect(progressToNextLevel(0)).toBe(0);
    expect(progressToNextLevel(1e9)).toBe(1);
  });
});

describe("artStage", () => {
  it("maps 10 growth levels onto 5 art stages", () => {
    expect([1, 2, 3, 4, 9, 10].map(artStage)).toEqual([1, 1, 2, 2, 5, 5]);
  });
});

describe("densityForQuantity (appearance only)", () => {
  it("grows with quantity but saturates", () => {
    expect(densityForQuantity(0)).toBe(0.2);
    expect(densityForQuantity(10)).toBeGreaterThan(densityForQuantity(1));
    expect(densityForQuantity(100)).toBe(1);
    expect(densityForQuantity(1_000_000)).toBe(1);
  });

  it("does not change the level: same R$ value, different share counts", () => {
    // R$ 100 em 1 cota de R$ 100 ou em 10 cotas de R$ 10: mesmo nível.
    expect(levelForValue(1 * 100)).toBe(levelForValue(10 * 10));
  });
});

describe("seedlingCount", () => {
  it("counts one seedling per month with a contribution, whatever the amount", () => {
    expect(
      seedlingCount(["2026-01-05", "2026-01-20", "2026-02-03", "2026-04-10"]),
    ).toBe(3);
    expect(seedlingCount([])).toBe(0);
    expect(seedlingCount(["bad-date"])).toBe(0);
  });
});
