// Níveis visuais das construções (1 a 5).
// Na Fase 3, o nível passa a ser calculado a partir do valor investido.

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 5;

/** Altura extra, em pixels, que cada nível acima do 1 acrescenta ao prédio. */
export const HEIGHT_PER_LEVEL = 10;

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return MIN_LEVEL;
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, Math.round(level)));
}

/** Altura total do prédio na tela, a partir da altura base do tipo. */
export function buildingHeight(baseHeight: number, level: number): number {
  return baseHeight + (clampLevel(level) - MIN_LEVEL) * HEIGHT_PER_LEVEL;
}
