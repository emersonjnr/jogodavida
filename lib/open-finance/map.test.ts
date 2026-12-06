import { describe, expect, it } from "vitest";

import { mapInvestments } from "./map";

describe("mapInvestments", () => {
  it("ações e ETFs com código viram ativos de bolsa; o resto vira renda fixa", () => {
    const r = mapInvestments([
      {
        code: "PETR4",
        type: "EQUITY",
        subtype: "STOCK",
        quantity: 100,
        value: 38.5,
      },
      { code: "BOVA11", type: "ETF", quantity: 10, amount: 1200 },
      {
        name: "Tesouro Selic 2029",
        type: "FIXED_INCOME",
        subtype: "TREASURY",
        balance: 5321.17,
      },
      { name: "CDB Banco X", type: "FIXED_INCOME", amount: 1000 },
    ]);
    expect(r.market).toEqual([
      { ticker: "PETR4", quantity: 100, price: 38.5 },
      { ticker: "BOVA11", quantity: 10, price: 120 },
    ]);
    expect(r.fixed).toEqual([
      { label: "Tesouro Selic 2029", value: 5321.17 },
      { label: "CDB Banco X", value: 1000 },
    ]);
    expect(r.ignoredRows).toBe(0);
  });

  it("soma o mesmo ticker vindo de contas diferentes e ignora resgatados ou sem valor", () => {
    const r = mapInvestments([
      { code: "itsa4", type: "EQUITY", quantity: 10, value: 10 },
      { code: "ITSA4", type: "EQUITY", quantity: 30, value: 12 },
      {
        code: "VALE3",
        type: "EQUITY",
        quantity: 5,
        value: 60,
        status: "TOTAL_WITHDRAWAL",
      },
      { name: "Fundo sem saldo", type: "MUTUAL_FUND", balance: 0 },
    ]);
    expect(r.market).toEqual([{ ticker: "ITSA4", quantity: 40, price: 11.5 }]);
    expect(r.fixed).toEqual([]);
    expect(r.ignoredRows).toBe(1);
  });

  it("ação sem código de negociação válido entra como renda fixa pelo nome", () => {
    const r = mapInvestments([
      {
        name: "Ações exterior",
        code: "AAPL",
        type: "EQUITY",
        quantity: 2,
        balance: 2000,
      },
    ]);
    expect(r.market).toEqual([]);
    expect(r.fixed).toEqual([{ label: "Ações exterior", value: 2000 }]);
  });
});
