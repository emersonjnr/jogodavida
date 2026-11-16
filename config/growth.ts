// Regras de crescimento da cidade (decisão 020 em docs/DECISIONS.md).
//
// - NÍVEL vem do VALOR investido no ativo (em R$), em faixas que mais ou menos
//   dobram: quem investe pouco sobe de nível com frequência.
// - QUANTIDADE DE COTAS só muda a APARÊNCIA (ex.: plantação mais cheia),
//   nunca dá nível nem pontos (para não premiar ações de preço baixo).
// - Cada MÊS com aporte planta uma muda, de qualquer valor (constância).

/** Valor mínimo (R$) para cada nível. Índice 0 = nível 1. */
export const LEVEL_THRESHOLDS = [
  0, 100, 250, 500, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000,
] as const;

export const MAX_GROWTH_LEVEL = LEVEL_THRESHOLDS.length;

/** Quantas cotas deixam a aparência "cheia" (densidade máxima). */
export const FULL_DENSITY_QUANTITY = 100;

/** Faixas de patrimônio do onboarding (opcional; guardamos só a faixa). */
export const WEALTH_BANDS = [
  "none",
  "lt_1k",
  "1k_10k",
  "10k_100k",
  "gt_100k",
  "undisclosed",
] as const;

export type WealthBand = (typeof WEALTH_BANDS)[number];
