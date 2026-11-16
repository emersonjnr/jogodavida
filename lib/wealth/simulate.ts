import { DEMO_VALUE_BY_LEVEL, type MarketProfile } from "@/config/wealth";
import { clampLevel } from "@/lib/city/levels";

// Simulação de mercado (funções puras). Cada construção de investimento tem um
// "fator" que começa em 1 e sobe ou desce a cada pregão simulado.
// Valor = valor de exemplo do nível × fator.

export interface Holding {
  id: string;
  level: number;
}

export function demoBaseValue(level: number): number {
  return DEMO_VALUE_BY_LEVEL[clampLevel(level) - 1] ?? 0;
}

/** Número com distribuição normal (média 0, desvio 1), a partir de um gerador uniforme. */
export function gaussian(rand: () => number): number {
  const u = Math.max(rand(), Number.EPSILON);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Próximo fator depois de um pregão. Limitado para a simulação nunca "explodir". */
export function nextFactor(
  factor: number,
  profile: MarketProfile,
  rand: () => number,
): number {
  const change = profile.drift + profile.volatility * gaussian(rand);
  return Math.min(5, Math.max(0.2, factor * (1 + change)));
}

export function holdingValue(holding: Holding, factor = 1): number {
  return demoBaseValue(holding.level) * factor;
}

export function totalValue(
  holdings: readonly Holding[],
  factors: ReadonlyMap<string, number>,
): number {
  return holdings.reduce(
    (sum, h) => sum + holdingValue(h, factors.get(h.id) ?? 1),
    0,
  );
}

/** Variação entre dois valores, como fração (0.01 = +1%). Zero se não havia valor antes. */
export function relativeChange(before: number, after: number): number {
  return before > 0 ? after / before - 1 : 0;
}
