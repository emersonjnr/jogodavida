import { describe, expect, it } from "vitest";

import { pointsForLevel } from "@/config/progression";

import {
  computeProgress,
  currentStreak,
  firstDrawdown,
  fullMonthsBetween,
  levelForPoints,
  streaks,
  type ProgressInput,
} from "./progress";

const base: ProgressInput = {
  today: "2026-11-16",
  accountSince: "2026-11-01",
  positions: [],
  contributions: [],
  dividends: [],
};

const unlockedOn = (p: ReturnType<typeof computeProgress>, id: string) =>
  p.achievements.find((a) => a.id === id)?.unlockedOn ?? null;

describe("helpers", () => {
  it("counts full months", () => {
    expect(fullMonthsBetween("2026-01-15", "2026-03-14")).toBe(1);
    expect(fullMonthsBetween("2026-01-15", "2026-03-15")).toBe(2);
    expect(fullMonthsBetween("2026-05-01", "2026-03-01")).toBe(0);
  });

  it("finds the longest run of consecutive months (also across years)", () => {
    expect(
      streaks(["2025-11", "2025-12", "2026-01", "2026-03", "2026-04"], 3),
    ).toEqual({ longest: 3, reachedOn: "2026-01" });
    expect(streaks([], 6)).toEqual({ longest: 0, reachedOn: null });
  });

  it("detects a 10% drop from the peak, ignoring prices before holding", () => {
    const history = [
      { date: "2026-01-05", close: 20 },
      { date: "2026-02-01", close: 10 },
      { date: "2026-03-01", close: 12 },
      { date: "2026-03-20", close: 10.7 },
      { date: "2026-03-10", close: 11 },
    ];
    // desde fevereiro: pico 12 → 10,7 é queda de 10,8%
    expect(firstDrawdown(history, "2026-02-01")).toBe("2026-03-20");
    expect(firstDrawdown(history, "2026-03-01", 0.2)).toBeNull();
  });

  it("current streak keeps last month's run while this month is open", () => {
    const months = ["2026-08", "2026-09", "2026-10"];
    expect(currentStreak(months, "2026-11-16")).toBe(3);
    expect(currentStreak([...months, "2026-11"], "2026-11-16")).toBe(4);
    expect(currentStreak(months, "2026-12-01")).toBe(0);
    expect(currentStreak(["2025-12", "2026-01"], "2026-01-10")).toBe(2);
  });

  it("levels grow a bit harder each time", () => {
    expect([1, 2, 3, 4, 5].map(pointsForLevel)).toEqual([
      0, 150, 450, 900, 1500,
    ]);
    expect(levelForPoints(0)).toBe(1);
    expect(levelForPoints(449)).toBe(2);
    expect(levelForPoints(450)).toBe(3);
  });
});

describe("computeProgress", () => {
  it("a brand-new city starts at level 1 with nothing unlocked", () => {
    const p = computeProgress(base);
    expect(p.xp).toBe(0);
    expect(p.level).toBe(1);
    expect(p.achievements.every((a) => a.unlockedOn === null)).toBe(true);
    expect(p.bonuses).toEqual([]);
    expect(p.secondarySlots).toBe(0);
  });

  it("never uses money: R$ 100 and R$ 10.000 per month score the same", () => {
    const months = ["2026-06", "2026-07", "2026-08"];
    const make = (amount: number) =>
      computeProgress({
        ...base,
        positions: [
          {
            id: "a",
            sector: "farmer",
            ticker: "AAAA11",
            quantity: amount,
            since: "2026-06-10",
          },
        ],
        contributions: months.map((m) => ({
          positionId: "a",
          date: `${m}-10`,
          amount,
        })),
      });
    expect(make(100).xp).toBe(make(10_000).xp);
  });

  it("rewards steady contributions, diversification, reserve, holding and harvests", () => {
    const p = computeProgress({
      ...base,
      accountSince: "2025-11-01",
      positions: [
        {
          id: "v",
          sector: "saver",
          ticker: null,
          quantity: null,
          since: "2026-01-10",
        },
        {
          id: "f",
          sector: "farmer",
          ticker: "AAAA11",
          quantity: 10,
          since: "2026-02-10",
        },
        {
          id: "h",
          sector: "builder",
          ticker: "BBBB11",
          quantity: 5,
          since: "2026-08-10",
        },
      ],
      contributions: [
        ...[
          "2026-01",
          "2026-02",
          "2026-03",
          "2026-04",
          "2026-05",
          "2026-06",
        ].map((m) => ({ positionId: "f", date: `${m}-10` })),
        { positionId: "h", date: "2026-08-10" },
        { positionId: "h", date: "2026-08-20" }, // mesmo mês: conta uma vez
      ],
      dividends: [
        { positionId: "h", date: "2026-09-15" },
        { positionId: "h", date: "2026-09-30" },
        { positionId: "h", date: "2026-10-15" },
      ],
    });
    const xp = Object.fromEntries(p.items.map((i) => [i.source, i.xp]));
    expect(xp).toEqual({
      contributionMonth: 7 * 100,
      streak: 5 * 50,
      sector: 3 * 150,
      reserve: 200,
      // meses completos até 16/11: cofre 10, fazenda 9, casa 3
      holding: (10 + 9 + 3) * 10,
      harvest: 2 * 30,
      lesson: 0,
    });
    expect(p.tenureMonths).toBe(12);
    expect(p.points).toBe(p.xp + 12 * 50);
    expect(p.sectors).toEqual(["saver", "farmer", "builder"]);
    expect(p.bonuses).toEqual(["plaza"]);
    expect(unlockedOn(p, "first_contribution")).toBe("2026-01-10");
    expect(unlockedOn(p, "emergency_reserve")).toBe("2026-01-10");
    expect(unlockedOn(p, "diversified")).toBe("2026-08-10");
    expect(unlockedOn(p, "streak_6")).toBe("2026-06-01");
    expect(unlockedOn(p, "first_harvest")).toBe("2026-09-15");
    expect(unlockedOn(p, "one_year")).toBe("2026-11-01");
    expect(unlockedOn(p, "held_through_drop")).toBeNull();
  });

  it("caps holding months per position", () => {
    const p = computeProgress({
      ...base,
      positions: [
        {
          id: "a",
          sector: "farmer",
          ticker: null,
          quantity: 1,
          since: "2020-01-01",
        },
      ],
    });
    expect(p.items.find((i) => i.source === "holding")?.count).toBe(24);
  });

  it("'held through a drop' needs the position to still be held", () => {
    const history = new Map([
      [
        "AAAA11",
        [
          { date: "2026-10-01", close: 10 },
          { date: "2026-10-20", close: 8.5 },
        ],
      ],
    ]);
    const position = {
      id: "a",
      sector: "farmer",
      ticker: "AAAA11",
      since: "2026-09-01",
    };
    const held = computeProgress({
      ...base,
      history,
      positions: [{ ...position, quantity: 10 }],
    });
    expect(unlockedOn(held, "held_through_drop")).toBe("2026-10-20");
    const sold = computeProgress({
      ...base,
      history,
      positions: [{ ...position, quantity: 0 }],
    });
    expect(unlockedOn(sold, "held_through_drop")).toBeNull();
  });

  it("opens secondary career slots and more bonuses as the city grows", () => {
    const sectors = [
      "saver",
      "farmer",
      "builder",
      "merchant",
      "tech",
      "energy",
      "health",
    ];
    const p = computeProgress({
      ...base,
      accountSince: "2023-01-01",
      positions: sectors.map((sector, i) => ({
        id: sector,
        sector,
        ticker: null,
        quantity: 1,
        since: `2024-0${i + 1}-01`,
      })),
    });
    expect(p.bonuses).toEqual(["plaza", "park", "statue"]);
    expect(p.level).toBeGreaterThanOrEqual(8);
    expect(p.secondarySlots).toBeGreaterThanOrEqual(2);
  });
});

describe("lessons", () => {
  it("gives XP once per real lesson and the scholar badge when all are done", async () => {
    const { LESSONS } = await import("@/config/lessons");
    const some = computeProgress({
      ...base,
      lessons: [
        { slug: "liquidity", date: "2026-11-10" },
        { slug: "liquidity", date: "2026-11-05" },
        { slug: "made_up", date: "2026-11-05" },
      ],
    });
    expect(some.items.find((i) => i.source === "lesson")).toEqual({
      source: "lesson",
      count: 1,
      xp: 80,
    });
    expect(some.lessonsDone).toBe(1);
    expect(unlockedOn(some, "scholar")).toBeNull();

    const all = computeProgress({
      ...base,
      lessons: LESSONS.map((l, i) => ({
        slug: l.slug,
        date: `2026-11-0${(i % 9) + 1}`,
      })),
    });
    expect(all.lessonsDone).toBe(LESSONS.length);
    expect(unlockedOn(all, "scholar")).toBe(
      `2026-11-0${((LESSONS.length - 1) % 9) + 1}`,
    );
  });
});
