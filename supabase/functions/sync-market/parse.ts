// Leitura da resposta da brapi (/api/quote/list). Função PURA, sem Deno nem Node:
// é testada pelo Vitest (lib/market-data/parse.test.ts) e usada pela Edge Function.

export interface AssetRow {
  ticker: string;
  name: string;
  asset_type: string;
  sub_type: string | null;
  sector: string | null;
  subsector: string | null;
  logo_url: string | null;
}

export interface PriceRow {
  ticker: string;
  price_date: string;
  close: number;
  change_pct: number | null;
}

const TICKER = /^[A-Z0-9]{4,12}$/;

function text(value: unknown, max = 200): string | null {
  return typeof value === "string" && value.trim()
    ? value.trim().slice(0, max)
    : null;
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Converte uma página da listagem em linhas de ativos e preços, descartando itens inválidos. */
export function parseListPage(
  json: unknown,
  priceDate: string,
): { assets: AssetRow[]; prices: PriceRow[] } {
  const stocks = (json as { stocks?: unknown })?.stocks;
  const assets: AssetRow[] = [];
  const prices: PriceRow[] = [];
  if (!Array.isArray(stocks)) return { assets, prices };

  for (const item of stocks) {
    // Itens vazios ou que não são objetos são ignorados (não derrubam a sincronização).
    if (typeof item !== "object" || item === null) continue;
    const s = item as Record<string, unknown>;
    const ticker = text(s.stock, 12)?.toUpperCase();
    const type = text(s.type, 20);
    if (!ticker || !TICKER.test(ticker) || !type) continue;
    assets.push({
      ticker,
      name: text(s.name) ?? ticker,
      asset_type: type,
      sub_type: text(s.subType, 20),
      sector: text(s.sector, 60),
      subsector: text(s.subsector, 60),
      logo_url: text(s.logo, 300),
    });
    const close = num(s.close);
    if (close !== null && close >= 0) {
      prices.push({
        ticker,
        price_date: priceDate,
        close,
        change_pct: num(s.change),
      });
    }
  }
  return { assets, prices };
}

/** Data de hoje no fuso de São Paulo (AAAA-MM-DD), que é o dia do pregão. */
export function saoPauloDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(now);
}

/**
 * Histórico diário de UM ativo (/api/quote/{ticker}?range=1mo&interval=1d).
 * Calcula a variação de cada dia em relação ao fechamento anterior.
 */
export function parseHistory(json: unknown, ticker: string): PriceRow[] {
  const result = (json as { results?: unknown[] })?.results?.[0] as
    { historicalDataPrice?: unknown } | undefined;
  const points = result?.historicalDataPrice;
  if (!Array.isArray(points) || !TICKER.test(ticker)) return [];
  const rows: PriceRow[] = [];
  const sorted = points
    .filter((p): p is { date: number; close: number } => {
      const q = p as Record<string, unknown>;
      return (
        typeof q?.date === "number" &&
        num(q.close) !== null &&
        (q.close as number) >= 0
      );
    })
    .sort((a, b) => a.date - b.date);
  let previous: number | null = null;
  for (const p of sorted) {
    rows.push({
      ticker,
      price_date: saoPauloDate(new Date(p.date * 1000)),
      close: p.close,
      change_pct: previous
        ? Math.round((p.close / previous - 1) * 100 * 10000) / 10000
        : null,
    });
    previous = p.close;
  }
  // Um registro por dia (se vierem dois no mesmo dia, fica o último).
  return [...new Map(rows.map((r) => [r.price_date, r])).values()];
}
