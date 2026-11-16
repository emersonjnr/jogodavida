import type { Mirror } from "@/lib/market-data/classify";

export type PositionKind = "market" | "fixed_income";

/** Uma posição da carteira, já com o último preço e o "espelho" na cidade. */
export interface PortfolioPosition {
  id: string;
  kind: PositionKind;
  ticker: string | null;
  /** Nome para mostrar (nome do ativo ou o rótulo da renda fixa). */
  name: string;
  quantity: number | null;
  averagePrice: number | null;
  /** Renda fixa: valor atual informado pelo jogador. */
  fixedValue: number | null;
  /** Último fechamento (bolsa). */
  close: number | null;
  /** Variação do dia em % (ex.: -2.67). */
  changePct: number | null;
  priceDate: string | null;
  mirror: Mirror;
  /** Quando a posição foi registrada no jogo (ISO). */
  createdAt: string;
}

export interface ContributionRecord {
  id: string;
  positionId: string;
  date: string;
  amount: number;
}

export type DividendKind = "dividend" | "jcp" | "rent" | "interest";

/** Provento declarado pelo jogador (vira "colheita" na cidade). */
export interface DividendRecord {
  id: string;
  positionId: string;
  date: string;
  amount: number;
  kind: DividendKind;
}

/** Ativo encontrado na busca (dados públicos de mercado). */
export interface AssetSearchResult {
  ticker: string;
  name: string;
  subType: string | null;
  close: number | null;
  priceDate: string | null;
  mirror: Mirror;
}
