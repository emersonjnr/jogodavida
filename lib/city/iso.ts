// Matemática da projeção isométrica.
//
// O mapa é um grid quadrado comum (x, y), mas desenhado "girado e achatado":
// cada célula vira um losango com o dobro da largura em relação à altura.
// Estas funções convertem entre a posição no grid e a posição na tela.

export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export interface Point {
  x: number;
  y: number;
}

/** Ponto da tela correspondente ao canto de cima da célula (gx, gy). */
export function gridToScreen(gx: number, gy: number): Point {
  return {
    x: (gx - gy) * (TILE_WIDTH / 2),
    y: (gx + gy) * (TILE_HEIGHT / 2),
  };
}

/** Célula do grid que contém o ponto da tela (sx, sy). Operação inversa. */
export function screenToGrid(sx: number, sy: number): Point {
  const a = sx / (TILE_WIDTH / 2);
  const b = sy / (TILE_HEIGHT / 2);
  return {
    x: Math.floor((a + b) / 2),
    y: Math.floor((b - a) / 2),
  };
}

/** Quatro cantos (cima, direita, baixo, esquerda) de uma área w×h no chão. */
export function footprintCorners(
  gx: number,
  gy: number,
  w: number,
  h: number,
): [Point, Point, Point, Point] {
  return [
    gridToScreen(gx, gy),
    gridToScreen(gx + w, gy),
    gridToScreen(gx + w, gy + h),
    gridToScreen(gx, gy + h),
  ];
}

/** Desloca um ponto para cima (altura de um prédio, em pixels). */
export function raise(p: Point, height: number): Point {
  return { x: p.x, y: p.y - height };
}

/**
 * Contorno visível de uma caixa isométrica (6 pontos), usado para saber
 * se o clique/toque caiu em cima do prédio, mesmo na parte alta dele.
 */
export function boxOutline(
  gx: number,
  gy: number,
  w: number,
  h: number,
  height: number,
): Point[] {
  const [top, right, bottom, left] = footprintCorners(gx, gy, w, h);
  return [
    raise(top, height),
    raise(right, height),
    right,
    bottom,
    left,
    raise(left, height),
  ];
}

/** Teste clássico "ray casting": o ponto está dentro do polígono? */
export function pointInPolygon(p: Point, polygon: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!;
    const b = polygon[j]!;
    const crosses =
      a.y > p.y !== b.y > p.y &&
      p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}
