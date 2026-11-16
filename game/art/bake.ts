import type * as Phaser from "phaser";

// "Assa" um desenho estático (Graphics) em imagens. Um Graphics com milhares
// de formas é refeito a cada quadro; uma imagem é desenhada de uma vez só.
// O desenho é dividido em pedaços para caber no limite de textura dos celulares,
// e assado com resolução extra para continuar nítido com zoom.

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

let counter = 0;

export function bakeGraphics(
  scene: Phaser.Scene,
  g: Phaser.GameObjects.Graphics,
  bounds: Bounds,
  opts: { pieces?: number; resolution?: number; depth?: number } = {},
): Phaser.GameObjects.Image[] {
  const pieces = opts.pieces ?? 2;
  const pw = Math.ceil(bounds.width / pieces);
  const ph = Math.ceil(bounds.height / pieces);
  const renderer = scene.renderer;
  const maxSize =
    "getMaxTextureSize" in renderer ? renderer.getMaxTextureSize() : 4096;
  const scale = Math.min(opts.resolution ?? 2, maxSize / Math.max(pw, ph));
  const images: Phaser.GameObjects.Image[] = [];
  g.setScale(scale);
  for (let i = 0; i < pieces; i++) {
    for (let j = 0; j < pieces; j++) {
      const x0 = bounds.x + i * pw;
      const y0 = bounds.y + j * ph;
      const key = `baked-${++counter}`;
      const texture = scene.textures.addDynamicTexture(
        key,
        Math.ceil(pw * scale),
        Math.ceil(ph * scale),
      );
      if (!texture) continue;
      texture.draw(g, -x0 * scale, -y0 * scale).render();
      images.push(
        scene.add
          .image(x0, y0, key)
          .setOrigin(0, 0)
          .setScale(1 / scale)
          .setDepth(opts.depth ?? 0),
      );
    }
  }
  g.destroy();
  return images;
}
