// Conversão tela ↔ mundo para uma câmera com centro como origem (padrão do Phaser).
// Função pura, sem Phaser, para poder ser testada.

export interface CameraState {
  scrollX: number;
  scrollY: number;
  zoom: number;
  width: number;
  height: number;
}

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 2.5;

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** Ponto do mundo (mapa) que aparece no ponto (sx, sy) da tela. */
export function screenToWorld(cam: CameraState, sx: number, sy: number) {
  return {
    x: cam.scrollX + cam.width / 2 + (sx - cam.width / 2) / cam.zoom,
    y: cam.scrollY + cam.height / 2 + (sy - cam.height / 2) / cam.zoom,
  };
}

/**
 * Novo scroll para aplicar `newZoom` mantendo fixo o ponto sob o dedo/mouse
 * (sensação de "zoom onde estou apontando").
 */
export function zoomAround(
  cam: CameraState,
  sx: number,
  sy: number,
  newZoom: number,
) {
  const zoom = clampZoom(newZoom);
  const world = screenToWorld(cam, sx, sy);
  return {
    zoom,
    scrollX: world.x - cam.width / 2 - (sx - cam.width / 2) / zoom,
    scrollY: world.y - cam.height / 2 - (sy - cam.height / 2) / zoom,
  };
}
