import { describe, expect, it } from "vitest";

import {
  parseListPage,
  saoPauloDate,
} from "../../supabase/functions/sync-market/parse";

describe("parseListPage (brapi /quote/list)", () => {
  it("keeps valid assets and their closing prices", () => {
    const { assets, prices } = parseListPage(
      {
        stocks: [
          {
            stock: "PETR4",
            name: "PETROBRAS PN",
            close: 44.09,
            change: -2.67,
            logo: "https://icons.brapi.dev/icons/PETR4.svg",
            sector: "Energy Minerals",
            subsector: "Petróleo",
            type: "stock",
            subType: "stock",
          },
          {
            stock: "VGIA11",
            name: "FIAGRO",
            close: 8.17,
            change: null,
            type: "fund",
            subType: "fi-agro",
            sector: null,
          },
        ],
      },
      "2026-11-17",
    );
    expect(assets.map((a) => a.ticker)).toEqual(["PETR4", "VGIA11"]);
    expect(assets[1]).toMatchObject({ sub_type: "fi-agro", sector: null });
    expect(prices).toEqual([
      {
        ticker: "PETR4",
        price_date: "2026-11-17",
        close: 44.09,
        change_pct: -2.67,
      },
      {
        ticker: "VGIA11",
        price_date: "2026-11-17",
        close: 8.17,
        change_pct: null,
      },
    ]);
  });

  it("drops malformed items instead of failing the whole sync", () => {
    const { assets, prices } = parseListPage(
      {
        stocks: [
          { stock: "bad ticker!", type: "stock", close: 1 },
          { stock: "ABCD3", type: null, close: 1 },
          { stock: "WXYZ3", type: "stock", close: "12" },
          null,
        ],
      },
      "2026-11-17",
    );
    expect(assets.map((a) => a.ticker)).toEqual(["WXYZ3"]);
    expect(prices).toEqual([]);
  });

  it("returns nothing for an unexpected response", () => {
    expect(parseListPage({ error: true }, "2026-11-17")).toEqual({
      assets: [],
      prices: [],
    });
  });

  it("uses the São Paulo calendar day", () => {
    // 01:30 UTC do dia 18 ainda é dia 17 em São Paulo (UTC-3).
    expect(saoPauloDate(new Date("2026-11-18T01:30:00Z"))).toBe("2026-11-17");
  });
});

describe("parseHistory (brapi range=1mo)", () => {
  it("turns daily points into price rows with day-over-day change", async () => {
    const { parseHistory } =
      await import("../../supabase/functions/sync-market/parse");
    const day = (iso: string) => Date.parse(`${iso}T13:00:00Z`) / 1000;
    const rows = parseHistory(
      {
        results: [
          {
            historicalDataPrice: [
              { date: day("2026-11-12"), close: 10 },
              { date: day("2026-11-11"), close: 8 },
              { date: day("2026-11-13"), close: null },
            ],
          },
        ],
      },
      "ABCD3",
    );
    expect(rows).toEqual([
      { ticker: "ABCD3", price_date: "2026-11-11", close: 8, change_pct: null },
      { ticker: "ABCD3", price_date: "2026-11-12", close: 10, change_pct: 25 },
    ]);
  });

  it("ignores bad tickers and unexpected payloads", async () => {
    const { parseHistory } =
      await import("../../supabase/functions/sync-market/parse");
    expect(parseHistory({ results: [] }, "ABCD3")).toEqual([]);
    expect(
      parseHistory({ results: [{ historicalDataPrice: [] }] }, "bad!"),
    ).toEqual([]);
  });
});
