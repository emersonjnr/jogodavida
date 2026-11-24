import { describe, expect, it } from "vitest";

import { footprintOf, isInvestment } from "@/config/buildings";

import {
  allocation,
  beatFor,
  DEMO_MONTHLY,
  DEMO_MONTHS,
  demoDate,
  demoFrame,
} from "./story";

describe("demo story (Ana, fictional)", () => {
  it("splits exactly the monthly amount every month", () => {
    for (let m = 1; m <= DEMO_MONTHS; m++) {
      const sum = Object.values(allocation(m)).reduce((s, v) => s + v, 0);
      expect(sum).toBe(DEMO_MONTHLY);
    }
  });

  it("is deterministic", () => {
    expect(demoFrame(15).total).toBe(demoFrame(15).total);
    expect(demoFrame(15).extras).toEqual(demoFrame(15).extras);
  });

  it("starts with only the vault and ends with six sectors", () => {
    const first = demoFrame(1);
    const invest = (f: ReturnType<typeof demoFrame>) =>
      f.layout.buildings.filter((b) => isInvestment(b.type)).map((b) => b.type);
    expect(invest(first)).toEqual(["vault"]);
    const last = demoFrame(DEMO_MONTHS);
    expect(new Set(invest(last)).size).toBe(6);
    expect(last.invested).toBe(DEMO_MONTHLY * DEMO_MONTHS);
    expect(last.total).toBeGreaterThan(last.invested);
    expect(last.extras.some((e) => e.id.startsWith("bonus-"))).toBe(true);
  });

  it("never uses real tickers", () => {
    for (const p of demoFrame(DEMO_MONTHS).positions)
      expect(p.ticker).toBeNull();
  });

  it("shows a storm in the crash month, with a loss", () => {
    const crash = demoFrame(15);
    expect(crash.weather).toBe("storm");
    expect(crash.monthChange).toBeLessThan(0);
    expect([...crash.changes.values()].every((c) => c < 0)).toBe(true);
    expect(demoFrame(12).weather).toBe("sunny");
  });

  it("plants one seedling per month and harvests rent from the fund", () => {
    const f = demoFrame(9);
    expect(f.extras.filter((e) => e.type === "seedling")).toHaveLength(9);
    expect(f.harvests.get("fii")).toBeGreaterThan(0);
  });

  it("never overlaps buildings and stays inside the map", () => {
    for (const month of [1, 9, 13, 24]) {
      const f = demoFrame(month);
      const taken = new Set<string>();
      for (const b of [...f.layout.buildings, ...f.extras]) {
        const { w, h } = footprintOf(b.type);
        for (let dx = 0; dx < w; dx++)
          for (let dy = 0; dy < h; dy++) {
            const x = b.x + dx;
            const y = b.y + dy;
            expect(x).toBeLessThan(f.layout.size);
            expect(y).toBeLessThan(f.layout.size);
            const key = `${x},${y}`;
            expect(taken.has(key), `${b.id} at ${key} (month ${month})`).toBe(
              false,
            );
            taken.add(key);
          }
      }
    }
  });

  it("maps months to dates and to the story beats", () => {
    expect(demoDate(1)).toBe("2024-11-05");
    expect(demoDate(3)).toBe("2025-01-05");
    expect(demoDate(24)).toBe("2026-10-05");
    expect(beatFor(1)).toBe(1);
    expect(beatFor(8)).toBe(7);
    expect(beatFor(16)).toBe(15);
    expect(beatFor(24)).toBe(24);
  });
});
