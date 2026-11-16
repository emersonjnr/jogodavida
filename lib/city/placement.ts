import type { CityLayout, Footprint, PlacedBuilding } from "./types";

// Regras de posicionamento: dentro do mapa e sem encostar uma construção na outra.

export type PlacementResult =
  { ok: true } | { ok: false; reason: "out_of_bounds" | "overlap" };

/** Função que diz o tamanho (em células) de cada tipo de construção. */
export type FootprintOf = (type: string) => Footprint;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function overlaps(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  );
}

export function canPlace(
  layout: CityLayout,
  footprintOf: FootprintOf,
  type: string,
  x: number,
  y: number,
  /** Ao mover, a própria construção não conta como obstáculo. */
  ignoreId?: string,
): PlacementResult {
  const { w, h } = footprintOf(type);
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    y < 0 ||
    x + w > layout.size ||
    y + h > layout.size
  ) {
    return { ok: false, reason: "out_of_bounds" };
  }

  const target: Rect = { x, y, w, h };
  const blocked = layout.buildings.some(
    (b) =>
      b.id !== ignoreId &&
      overlaps(target, { x: b.x, y: b.y, ...footprintOf(b.type) }),
  );
  return blocked ? { ok: false, reason: "overlap" } : { ok: true };
}

/** Construção que ocupa a célula (x, y), se houver. */
export function buildingAt(
  layout: CityLayout,
  footprintOf: FootprintOf,
  x: number,
  y: number,
): PlacedBuilding | undefined {
  return layout.buildings.find((b) =>
    overlaps({ x, y, w: 1, h: 1 }, { x: b.x, y: b.y, ...footprintOf(b.type) }),
  );
}

/**
 * Ordem de desenho: no isométrico, quem está mais "perto da tela" (mais embaixo)
 * precisa ser desenhado por último para ficar na frente.
 */
export function drawOrder(b: PlacedBuilding, footprint: Footprint): number {
  return b.x + b.y + footprint.w + footprint.h;
}
