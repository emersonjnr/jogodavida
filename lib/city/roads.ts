import type { CityLayout } from "./types";

// Ruas se conectam sozinhas: cada pedaço olha os 4 vizinhos para saber
// para que lados a faixa amarela continua e onde vai calçada.

export interface RoadLinks {
  /** Vizinho em (x - 1, y). */
  xMinus: boolean;
  /** Vizinho em (x + 1, y). */
  xPlus: boolean;
  /** Vizinho em (x, y - 1). */
  yMinus: boolean;
  /** Vizinho em (x, y + 1). */
  yPlus: boolean;
}

export function roadLinks(
  layout: CityLayout,
  x: number,
  y: number,
  isRoad: (type: string) => boolean,
): RoadLinks {
  const roadAt = (cx: number, cy: number) =>
    layout.buildings.some((b) => b.x === cx && b.y === cy && isRoad(b.type));
  return {
    xMinus: roadAt(x - 1, y),
    xPlus: roadAt(x + 1, y),
    yMinus: roadAt(x, y - 1),
    yPlus: roadAt(x, y + 1),
  };
}

/** Texto curto que muda quando as conexões mudam (usado para saber se precisa redesenhar). */
export function linksKey(links: RoadLinks): string {
  return [links.xMinus, links.xPlus, links.yMinus, links.yPlus]
    .map((v) => (v ? 1 : 0))
    .join("");
}
