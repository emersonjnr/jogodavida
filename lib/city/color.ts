// Ajuste de cor para dar volume às caixas: o topo é mais claro e as laterais mais escuras.

/** Multiplica cada canal RGB por `factor` (<1 escurece, >1 clareia), limitado a 0–255. */
export function shade(color: number, factor: number): number {
  const channel = (shift: number) =>
    Math.min(255, Math.max(0, Math.round(((color >> shift) & 0xff) * factor)));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
