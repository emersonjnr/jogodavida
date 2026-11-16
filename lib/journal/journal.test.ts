import { describe, expect, it } from "vitest";

import type { PortfolioPosition } from "@/lib/portfolio/types";

import { buildJournal, weeklyMove } from "./journal";

const coffee: PortfolioPosition = {
  id: "p1",
  kind: "market",
  ticker: "VGIA11",
  name: "Fiagro",
  quantity: 40,
  averagePrice: 8,
  fixedValue: null,
  close: 8.5,
  changePct: 1,
  priceDate: "2026-11-16",
  mirror: { buildingType: "garden", career: "farmer", variety: "coffee" },
  createdAt: "2026-11-01T12:00:00Z",
};

describe("weeklyMove", () => {
  it("compares the last close with the close about a week before", () => {
    const move = weeklyMove([
      { date: "2026-11-16", close: 11 },
      { date: "2026-11-06", close: 9 },
      { date: "2026-11-09", close: 10 },
    ]);
    expect(move?.from).toEqual({ date: "2026-11-09", close: 10 });
    expect(move?.to).toEqual({ date: "2026-11-16", close: 11 });
  });

  it("uses the oldest point when there is less than a week of history", () => {
    expect(
      weeklyMove([
        { date: "2026-11-13", close: 10 },
        { date: "2026-11-16", close: 12 },
      ])?.from.date,
    ).toBe("2026-11-13");
  });

  it("needs at least two different days", () => {
    expect(weeklyMove([{ date: "2026-11-16", close: 10 }])).toBeNull();
    expect(weeklyMove([])).toBeNull();
  });
});

describe("buildJournal", () => {
  it("explains a weekly rise with the city metaphor", () => {
    const entries = buildJournal({
      positions: [coffee],
      history: new Map([
        [
          "VGIA11",
          [
            { date: "2026-11-09", close: 8 },
            { date: "2026-11-16", close: 8.4 },
          ],
        ],
      ]),
      contributions: [],
      dividends: [],
    });
    expect(entries[0]).toMatchObject({ tone: "up", date: "2026-11-16" });
    expect(entries[0]!.text).toContain(
      "Fazenda de café (VGIA11) cresceu 5,00% na semana",
    );
  });

  it("stays quiet on tiny moves", () => {
    const entries = buildJournal({
      positions: [coffee],
      history: new Map([
        [
          "VGIA11",
          [
            { date: "2026-11-09", close: 8 },
            { date: "2026-11-16", close: 8.01 },
          ],
        ],
      ]),
      contributions: [],
      dividends: [],
    });
    expect(entries).toEqual([]);
  });

  it("announces level changes, falls included", () => {
    // 40 cotas: R$ 400 (nível 3) → R$ 240 (nível 2)
    const entries = buildJournal({
      positions: [coffee],
      history: new Map([
        [
          "VGIA11",
          [
            { date: "2026-11-09", close: 10 },
            { date: "2026-11-16", close: 6 },
          ],
        ],
      ]),
      contributions: [],
      dividends: [],
    });
    expect(entries.map((e) => e.tone)).toEqual(["level", "down"]);
    expect(entries[0]!.text).toContain("voltou para o nível 2");
  });

  it("turns contributions into seedlings and dividends into harvests, newest first", () => {
    const entries = buildJournal({
      positions: [coffee],
      history: new Map(),
      contributions: [
        { id: "c1", positionId: "p1", date: "2026-10-05", amount: 100 },
      ],
      dividends: [
        {
          id: "d1",
          positionId: "p1",
          date: "2026-11-10",
          amount: 3.2,
          kind: "rent",
        },
      ],
    });
    expect(entries.map((e) => e.tone)).toEqual(["harvest", "seed"]);
    expect(entries[0]!.text).toMatch(
      /Colheita! Fazenda de café \(VGIA11\) rendeu R\$\s3,20 em rendimentos/,
    );
  });

  it("ignores records of positions that no longer exist", () => {
    const entries = buildJournal({
      positions: [],
      history: new Map(),
      contributions: [
        { id: "c1", positionId: "gone", date: "2026-10-05", amount: 100 },
      ],
      dividends: [],
    });
    expect(entries).toEqual([]);
  });
});
