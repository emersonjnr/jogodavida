import { describe, expect, it } from "vitest";

import { FIXED_INCOME_MIRROR } from "@/lib/market-data/classify";
import type { FootprintOf } from "@/lib/city/placement";
import type { CityLayout } from "@/lib/city/types";

import type { PortfolioPosition } from "./types";
import {
  findFreeSpot,
  investedAmount,
  newAveragePrice,
  positionValue,
  seedlingExtras,
  summarize,
} from "./valuation";

const mirror = { buildingType: "garden", career: "farmer", variety: "corn" };

function market(overrides: Partial<PortfolioPosition> = {}): PortfolioPosition {
  return {
    id: "m",
    kind: "market",
    ticker: "AAAA11",
    name: "Fundo A",
    quantity: 10,
    averagePrice: 10,
    fixedValue: null,
    close: 12,
    changePct: 2,
    priceDate: "2026-11-16",
    mirror,
    createdAt: "2026-11-01T12:00:00Z",
    ...overrides,
  };
}

const fixed: PortfolioPosition = {
  id: "f",
  kind: "fixed_income",
  ticker: null,
  name: "Tesouro Selic",
  quantity: null,
  averagePrice: null,
  fixedValue: 1000,
  close: null,
  changePct: null,
  priceDate: null,
  mirror: FIXED_INCOME_MIRROR,
  createdAt: "2026-11-01T12:00:00Z",
};

describe("valuation", () => {
  it("values market positions by the latest close and fixed income by the informed value", () => {
    expect(positionValue(market())).toBe(120);
    expect(investedAmount(market())).toBe(100);
    expect(positionValue(fixed)).toBe(1000);
  });

  it("falls back to the average price when there is no quote yet", () => {
    expect(positionValue(market({ close: null }))).toBe(100);
  });

  it("weights the daily change by position value", () => {
    // 120 subiu 2% hoje; 1000 de renda fixa não variou.
    const s = summarize([market(), fixed]);
    expect(s.total).toBe(1120);
    const yesterday = 120 / 1.02 + 1000;
    expect(s.dayChange).toBeCloseTo(1120 / yesterday - 1);
    expect(summarize([]).dayChange).toBe(0);
  });

  it("recalculates the average price after a new purchase", () => {
    expect(newAveragePrice(10, 10, 10, 20)).toBe(15);
    expect(newAveragePrice(0, 0, 5, 8)).toBe(8);
  });
});

describe("city helpers", () => {
  const footprints: FootprintOf = (t) =>
    t === "garden" ? { w: 2, h: 2 } : { w: 1, h: 1 };

  it("finds a free spot near the center", () => {
    const empty: CityLayout = { size: 10, buildings: [] };
    expect(findFreeSpot(empty, footprints, "house")).toEqual({ x: 5, y: 5 });
    const busy: CityLayout = {
      size: 10,
      buildings: [{ id: "a", type: "house", x: 5, y: 5, level: 1 }],
    };
    const spot = findFreeSpot(busy, footprints, "house");
    expect(spot).not.toEqual({ x: 5, y: 5 });
    expect(spot).not.toBeNull();
  });

  it("returns null when the city is full", () => {
    const full: CityLayout = {
      size: 2,
      buildings: [{ id: "a", type: "garden", x: 0, y: 0, level: 1 }],
    };
    expect(findFreeSpot(full, footprints, "house")).toBeNull();
  });

  it("plants one seedling per month with contributions, on free border tiles", () => {
    const layout: CityLayout = {
      size: 5,
      buildings: [{ id: "a", type: "house", x: 0, y: 4, level: 1 }],
    };
    const extras = seedlingExtras(
      [
        { id: "1", positionId: "p", date: "2026-01-10", amount: 100 },
        { id: "2", positionId: "p", date: "2026-01-25", amount: 50 },
        { id: "3", positionId: "p", date: "2026-02-10", amount: 100 },
      ],
      layout,
      footprints,
    );
    expect(extras).toHaveLength(2);
    expect(extras.every((e) => e.type === "seedling")).toBe(true);
    // A célula (0, 4) está ocupada pela casa: a primeira muda vai para (1, 4).
    expect(extras[0]).toMatchObject({ x: 1, y: 4 });
  });
});
