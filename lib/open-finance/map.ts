import type { StatementResult } from "../import/statement";

// Converte os investimentos que a Pluggy devolve (Open Finance) no mesmo
// formato do extrato importado. Assim o jogador revisa e confirma na mesma
// tela, e nada vira construção sem ele marcar.
// Campos usados: https://docs.pluggy.ai (Investment).

export interface PluggyInvestment {
  code?: string | null;
  name?: string | null;
  type?: string | null;
  subtype?: string | null;
  quantity?: number | null;
  /** preço unitário */
  value?: number | null;
  /** valor bruto total */
  amount?: number | null;
  /** valor líquido total */
  balance?: number | null;
  status?: string | null;
}

const TICKER = /^[A-Z]{4}\d{1,2}[A-Z]?$/;
/** Tipos que viram ativo de bolsa quando têm código de negociação. */
const MARKET_TYPES = new Set(["EQUITY", "ETF"]);

const positive = (n: number | null | undefined): n is number =>
  typeof n === "number" && Number.isFinite(n) && n > 0;

export function mapInvestments(
  list: readonly PluggyInvestment[],
): StatementResult {
  const market = new Map<string, { quantity: number; total: number }>();
  const fixed = new Map<string, number>();
  let ignoredRows = 0;

  for (const inv of list) {
    if (inv.status && inv.status !== "ACTIVE") continue;
    const code = (inv.code ?? "").trim().toUpperCase();
    const total = positive(inv.balance)
      ? inv.balance
      : positive(inv.amount)
        ? inv.amount
        : null;

    if (
      MARKET_TYPES.has(inv.type ?? "") &&
      TICKER.test(code) &&
      positive(inv.quantity)
    ) {
      const unit = positive(inv.value)
        ? inv.value
        : total !== null
          ? total / inv.quantity
          : 0;
      const prev = market.get(code) ?? { quantity: 0, total: 0 };
      market.set(code, {
        quantity: prev.quantity + inv.quantity,
        total: prev.total + unit * inv.quantity,
      });
      continue;
    }

    if (total === null) {
      ignoredRows++;
      continue;
    }
    const label =
      (inv.name ?? code ?? "").trim().slice(0, 60) || "Investimento";
    fixed.set(label, Math.round(((fixed.get(label) ?? 0) + total) * 100) / 100);
  }

  return {
    market: [...market].map(([ticker, m]) => ({
      ticker,
      quantity: m.quantity,
      price:
        m.total > 0 ? Math.round((m.total / m.quantity) * 100) / 100 : null,
    })),
    fixed: [...fixed].map(([label, value]) => ({ label, value })),
    ignoredRows,
  };
}
