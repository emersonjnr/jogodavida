import { describe, expect, it } from "vitest";

import { DEMO_VALUE_BY_LEVEL } from "@/config/wealth";
import { seeded } from "@/lib/city/hash";

import {
  demoBaseValue,
  gaussian,
  nextFactor,
  relativeChange,
  totalValue,
} from "./simulate";

describe("demo market simulation", () => {
  it("gives higher levels a higher example value", () => {
    expect(demoBaseValue(1)).toBe(DEMO_VALUE_BY_LEVEL[0]);
    expect(demoBaseValue(5)).toBeGreaterThan(demoBaseValue(4));
    expect(demoBaseValue(99)).toBe(DEMO_VALUE_BY_LEVEL[4]);
  });

  it("produces normally distributed noise with mean close to 0", () => {
    const rand = seeded(7);
    let sum = 0;
    for (let i = 0; i < 5000; i++) sum += gaussian(rand);
    expect(Math.abs(sum / 5000)).toBeLessThan(0.05);
  });

  it("keeps a zero-volatility asset growing only by its drift", () => {
    const next = nextFactor(1, { drift: 0.001, volatility: 0 }, Math.random);
    expect(next).toBeCloseTo(1.001);
  });

  it("never lets the factor collapse or explode", () => {
    const wild = { drift: 0, volatility: 10 };
    const rand = seeded(1);
    let factor = 1;
    for (let i = 0; i < 200; i++) {
      factor = nextFactor(factor, wild, rand);
      expect(factor).toBeGreaterThanOrEqual(0.2);
      expect(factor).toBeLessThanOrEqual(5);
    }
  });

  it("sums holdings using each factor (default 1)", () => {
    const holdings = [
      { id: "a", level: 1 },
      { id: "b", level: 2 },
    ];
    const total = totalValue(holdings, new Map([["b", 1.5]]));
    expect(total).toBe(DEMO_VALUE_BY_LEVEL[0] + DEMO_VALUE_BY_LEVEL[1] * 1.5);
  });

  it("computes relative change, including the empty case", () => {
    expect(relativeChange(100, 110)).toBeCloseTo(0.1);
    expect(relativeChange(0, 50)).toBe(0);
  });
});
