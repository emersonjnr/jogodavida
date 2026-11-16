import type {
  ContributionRecord,
  DividendRecord,
  PortfolioPosition,
} from "@/lib/portfolio/types";

import {
  computeProgress,
  sinceDates,
  type Progress,
  type ProgressPosition,
} from "./progress";

// Liga os dados da carteira à função de progressão.

/** Hoje no fuso do jogador (AAAA-MM-DD). */
export function localToday(): string {
  return new Date().toLocaleDateString("en-CA");
}

/**
 * Desde quando a posição é do jogador: a data do primeiro aporte (que ele
 * informa) ou, sem aportes, o dia em que ela foi registrada no jogo.
 */
export function positionsForProgress(
  positions: readonly PortfolioPosition[],
  contributions: readonly ContributionRecord[],
): ProgressPosition[] {
  const since = sinceDates(positions, contributions);
  return positions.map((p) => ({
    id: p.id,
    sector: p.mirror.career,
    ticker: p.ticker,
    quantity: p.kind === "market" ? p.quantity : null,
    since: since.get(p.id)!,
  }));
}

export function progressFor(data: {
  positions: readonly PortfolioPosition[];
  contributions: readonly ContributionRecord[];
  dividends: readonly DividendRecord[];
  accountCreatedAt: string | null;
  history?: ReadonlyMap<string, readonly { date: string; close: number }[]>;
  lessons?: readonly { slug: string; date: string }[];
  today?: string;
}): Progress {
  return computeProgress({
    today: data.today ?? localToday(),
    accountSince: data.accountCreatedAt?.slice(0, 10) ?? null,
    positions: positionsForProgress(data.positions, data.contributions),
    contributions: data.contributions,
    dividends: data.dividends,
    ...(data.history ? { history: data.history } : {}),
    ...(data.lessons ? { lessons: data.lessons } : {}),
  });
}
