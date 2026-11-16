import {
  FULL_DENSITY_QUANTITY,
  LEVEL_THRESHOLDS,
  MAX_GROWTH_LEVEL,
} from "@/config/growth";

// Funções puras do crescimento (decisão 020). Sem tela nem banco: fáceis de testar.

/** Nível (1 a 10) a partir do valor atual da posição, em R$. Zero ou negativo = 0 (sem construção). */
export function levelForValue(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (value >= LEVEL_THRESHOLDS[i]!) level = i + 1;
  }
  return level;
}

/** Quanto falta (0 a 1) para o próximo nível; 1 no nível máximo. */
export function progressToNextLevel(value: number): number {
  const level = levelForValue(value);
  if (level === 0) return 0;
  if (level >= MAX_GROWTH_LEVEL) return 1;
  const from = LEVEL_THRESHOLDS[level - 1]!;
  const to = LEVEL_THRESHOLDS[level]!;
  return Math.min(1, Math.max(0, (value - from) / (to - from)));
}

/** A arte tem 5 estágios; os 10 níveis de crescimento são mapeados neles (2 níveis por estágio). */
export function artStage(level: number): number {
  if (level <= 0) return 1;
  return Math.min(5, Math.ceil(level / 2));
}

/**
 * Densidade visual (0,2 a 1) pela quantidade de cotas: SÓ aparência.
 * Escala logarítmica: as primeiras cotas mudam bastante, depois vai saturando.
 */
export function densityForQuantity(quantity: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) return 0.2;
  const ratio =
    Math.log10(1 + quantity) / Math.log10(1 + FULL_DENSITY_QUANTITY);
  return Math.min(1, 0.2 + 0.8 * ratio);
}

/** Uma muda por mês distinto com aporte (datas ISO "AAAA-MM-DD"). Valor do aporte não importa. */
export function seedlingCount(contributionDates: readonly string[]): number {
  const months = new Set(
    contributionDates
      .filter((d) => /^\d{4}-\d{2}/.test(d))
      .map((d) => d.slice(0, 7)),
  );
  return months.size;
}
