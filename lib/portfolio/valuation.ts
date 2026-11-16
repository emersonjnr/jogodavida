import { CITY_SIZE } from "@/config/buildings";
import { canPlace, type FootprintOf } from "@/lib/city/placement";
import type { CityLayout, PlacedBuilding } from "@/lib/city/types";

import type { ContributionRecord, PortfolioPosition } from "./types";

// Contas da carteira e ajudantes da cidade (funções puras, testadas).

/** Valor atual da posição em R$. Sem cotação ainda, usa o preço médio. */
export function positionValue(p: PortfolioPosition): number {
  if (p.kind === "fixed_income") return p.fixedValue ?? 0;
  const price = p.close ?? p.averagePrice ?? 0;
  return (p.quantity ?? 0) * price;
}

/** Quanto foi investido (quantidade × preço médio). Renda fixa: o valor informado. */
export function investedAmount(p: PortfolioPosition): number {
  if (p.kind === "fixed_income") return p.fixedValue ?? 0;
  return (p.quantity ?? 0) * (p.averagePrice ?? 0);
}

/** Variação do dia como fração (0.01 = +1%). Renda fixa não tem variação diária aqui. */
export function dayChange(p: PortfolioPosition): number {
  return p.kind === "market" && p.changePct !== null ? p.changePct / 100 : 0;
}

export interface PortfolioSummary {
  total: number;
  invested: number;
  /** Variação do dia da carteira inteira, ponderada pelo valor de cada posição. */
  dayChange: number;
}

export function summarize(
  positions: readonly PortfolioPosition[],
): PortfolioSummary {
  const total = positions.reduce((sum, p) => sum + positionValue(p), 0);
  const invested = positions.reduce((sum, p) => sum + investedAmount(p), 0);
  // Valor de ontem = hoje / (1 + variação); a soma dá a variação ponderada.
  const yesterday = positions.reduce(
    (sum, p) => sum + positionValue(p) / (1 + dayChange(p)),
    0,
  );
  return {
    total,
    invested,
    dayChange: yesterday > 0 ? total / yesterday - 1 : 0,
  };
}

/** Novo preço médio depois de comprar mais `qty` cotas a `price`. */
export function newAveragePrice(
  currentQty: number,
  currentAvg: number,
  qty: number,
  price: number,
): number {
  const totalQty = currentQty + qty;
  if (totalQty <= 0) return 0;
  return (currentQty * currentAvg + qty * price) / totalQty;
}

/**
 * Primeiro lugar livre para uma construção nova, procurando em espiral a
 * partir do centro do mapa. Null se a cidade estiver cheia.
 */
export function findFreeSpot(
  layout: CityLayout,
  footprintOf: FootprintOf,
  type: string,
): { x: number; y: number } | null {
  const center = Math.floor(layout.size / 2);
  for (let radius = 0; radius < layout.size; radius++) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const x = center + dx;
        const y = center + dy;
        if (canPlace(layout, footprintOf, type, x, y).ok) return { x, y };
      }
    }
  }
  return null;
}

/**
 * Mudas de aporte (decisão 020): uma por mês com aporte, plantadas na borda
 * do mapa (o "jardim" da cidade), pulando células ocupadas. Não são salvas:
 * são recalculadas a partir dos aportes.
 */
export function seedlingExtras(
  contributions: readonly ContributionRecord[],
  layout: CityLayout,
  footprintOf: FootprintOf,
): PlacedBuilding[] {
  const months = [
    ...new Set(contributions.map((c) => c.date.slice(0, 7))),
  ].sort();
  const size = layout.size || CITY_SIZE;
  const ring: { x: number; y: number }[] = [];
  for (let i = 0; i < size; i++) ring.push({ x: i, y: size - 1 });
  for (let i = size - 2; i >= 0; i--) ring.push({ x: size - 1, y: i });
  const free = ring.filter(
    (c) => canPlace(layout, footprintOf, "seedling", c.x, c.y).ok,
  );
  return months.slice(0, free.length).map((month, i) => ({
    id: `seedling-${month}`,
    type: "seedling",
    x: free[i]!.x,
    y: free[i]!.y,
    level: 1,
  }));
}
