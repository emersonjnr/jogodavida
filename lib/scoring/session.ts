import type {
  ContributionRecord,
  DividendRecord,
  PortfolioPosition,
} from "@/lib/portfolio/types";

import {
  computeProgress,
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
  const first = new Map<string, string>();
  for (const c of contributions) {
    const current = first.get(c.positionId);
    if (!current || c.date < current) first.set(c.positionId, c.date);
  }
  return positions.map((p) => {
    const created = p.createdAt.slice(0, 10);
    const contributed = first.get(p.id);
    return {
      id: p.id,
      sector: p.mirror.career,
      ticker: p.ticker,
      quantity: p.kind === "market" ? p.quantity : null,
      since: contributed && contributed < created ? contributed : created,
    };
  });
}

export function progressFor(data: {
  positions: readonly PortfolioPosition[];
  contributions: readonly ContributionRecord[];
  dividends: readonly DividendRecord[];
  accountCreatedAt: string | null;
  history?: ReadonlyMap<string, readonly { date: string; close: number }[]>;
  today?: string;
}): Progress {
  return computeProgress({
    today: data.today ?? localToday(),
    accountSince: data.accountCreatedAt?.slice(0, 10) ?? null,
    positions: positionsForProgress(data.positions, data.contributions),
    contributions: data.contributions,
    dividends: data.dividends,
    ...(data.history ? { history: data.history } : {}),
  });
}
