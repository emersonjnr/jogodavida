import type { Sheet } from "./sheets";

// Entende o extrato de posição (B3 / corretoras) a partir das abas da planilha.
// Não depende de um layout fixo: procura colunas pelo NOME (com variações) e
// reconhece códigos de ativos (ex.: PETR4, MXRF11) no texto.

export interface ImportedMarket {
  ticker: string;
  quantity: number;
  /** Preço médio ou de fechamento, se o arquivo trouxer. */
  price: number | null;
}

export interface ImportedFixed {
  label: string;
  value: number;
}

export interface StatementResult {
  market: ImportedMarket[];
  fixed: ImportedFixed[];
  /** Linhas com dados que não foram entendidas (para avisar o jogador). */
  ignoredRows: number;
}

const TICKER = /\b([A-Z]{4}\d{1,2}[A-Z]?)\b/;
const FIXED_SHEET = /tesouro|renda fixa|cdb|lci|lca|deb[eê]nture|cri\b|cra\b/i;

/** Minúsculas e sem acento, para comparar nomes de colunas. */
function norm(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const HEADERS = {
  ticker: [
    "codigo de negociacao",
    "codigo",
    "ticker",
    "ativo",
    "papel",
    "acao",
  ],
  product: ["produto", "descricao", "nome", "titulo"],
  quantity: [
    "quantidade",
    "qtd",
    "qtde",
    "quantidade disponivel",
    "quantidade total",
  ],
  price: ["preco medio", "preco de fechamento", "preco", "cotacao", "pm"],
  value: [
    "valor atualizado",
    "valor liquido",
    "valor bruto",
    "valor atual",
    "saldo",
    "valor",
  ],
} as const;

type Column = keyof typeof HEADERS;

/** Primeira coluna cujo título bate com algum nome da lista (na ordem de preferência). */
function findColumn(header: string[], names: readonly string[]): number {
  const cells = header.map(norm);
  for (const name of names) {
    const i = cells.indexOf(name);
    if (i >= 0) return i;
  }
  for (const name of names) {
    const i = cells.findIndex((c) => c.startsWith(name));
    if (i >= 0) return i;
  }
  return -1;
}

/**
 * Número em texto. CSV brasileiro: "1.234,56". XLSX guarda o número "cru": "1234.56".
 */
export function parseNumber(
  text: string | undefined,
  brazilian: boolean,
): number | null {
  if (!text) return null;
  let s = text.replace(/R\$|\s|%/g, "");
  if (!s || s === "-") return null;
  if (brazilian || s.includes(",")) {
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function headerRow(rows: string[][]): number {
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const row = rows[i]!;
    if (
      findColumn(row, HEADERS.quantity) >= 0 ||
      findColumn(row, HEADERS.value) >= 0
    )
      return i;
  }
  return -1;
}

export function parseStatement(sheets: readonly Sheet[]): StatementResult {
  const market = new Map<
    string,
    { quantity: number; cost: number; priced: number }
  >();
  const fixed = new Map<string, number>();
  let ignoredRows = 0;

  for (const sheet of sheets) {
    const h = headerRow(sheet.rows);
    if (h < 0) continue;
    const header = sheet.rows[h]!;
    const col = Object.fromEntries(
      (Object.keys(HEADERS) as Column[]).map((k) => [
        k,
        findColumn(header, HEADERS[k]),
      ]),
    ) as Record<Column, number>;
    const brazilian = sheet.brazilianNumbers ?? false;
    const isFixedSheet = FIXED_SHEET.test(sheet.name);

    for (const row of sheet.rows.slice(h + 1)) {
      const cell = (c: number) => (c >= 0 ? (row[c] ?? "") : "");
      const filled = row.filter((c) => c !== "");
      if (filled.length === 0) continue;
      if (/^total/i.test(norm(filled[0] ?? ""))) continue;

      const ticker = (TICKER.exec(cell(col.ticker)) ??
        TICKER.exec(cell(col.product)))?.[1];
      const quantity = parseNumber(cell(col.quantity), brazilian);
      const value = parseNumber(cell(col.value), brazilian);
      let price = parseNumber(cell(col.price), brazilian);

      if (ticker && !isFixedSheet && quantity !== null && quantity > 0) {
        if (price === null && value !== null && value > 0)
          price = value / quantity;
        const acc = market.get(ticker) ?? { quantity: 0, cost: 0, priced: 0 };
        acc.quantity += quantity;
        if (price !== null && price > 0) {
          acc.cost += price * quantity;
          acc.priced += quantity;
        }
        market.set(ticker, acc);
        continue;
      }

      const label = (cell(col.product) || cell(col.ticker)).slice(0, 60);
      if ((isFixedSheet || !ticker) && label && value !== null && value > 0) {
        fixed.set(label, (fixed.get(label) ?? 0) + value);
        continue;
      }
      ignoredRows++;
    }
  }

  return {
    market: [...market.entries()]
      .map(([ticker, a]) => ({
        ticker,
        quantity: Math.round(a.quantity * 1e6) / 1e6,
        price:
          a.priced > 0 ? Math.round((a.cost / a.priced) * 1e6) / 1e6 : null,
      }))
      .sort((a, b) => a.ticker.localeCompare(b.ticker)),
    fixed: [...fixed.entries()]
      .map(([label, value]) => ({
        label,
        value: Math.round(value * 100) / 100,
      }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    ignoredRows,
  };
}
