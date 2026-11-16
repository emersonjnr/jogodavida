import * as Phaser from "phaser";

import { mix, shade } from "@/lib/city/color";
import { seeded } from "@/lib/city/hash";

import { IsoPen } from "./pen";

// Cenário em volta da cidade: uma ilha com barranco de terra, praia, mar com
// ondas, um barquinho passeando e nuvens. Tudo desenhado por código.

export const WATER_COLOR = 0x4fb0dc;
const SHALLOW = 0x7fd3ee;
const SAND = 0xf0d9a0;
const EARTH = 0x8b5a2b;
const GRASS_A = 0x86d36f;
const GRASS_B = 0x74c462;
const CLIFF = 22;

export interface Environment {
  update(deltaMs: number): void;
}

export function createEnvironment(
  scene: Phaser.Scene,
  size: number,
): Environment {
  const rand = seeded(20261116);
  const g = scene.add.graphics().setDepth(0);
  const pen = new IsoPen(g, 0, 0);
  const p = pen.p.bind(pen);
  const diamond = (a: number, b: number, z: number) => [
    p(a, a, z),
    p(b, a, z),
    p(b, b, z),
    p(a, b, z),
  ];

  // mar raso e praia
  pen.poly(SHALLOW, diamond(-2.4, size + 2.4, -CLIFF), 0.85);
  pen.poly(SAND, diamond(-0.9, size + 0.9, -CLIFF));
  pen.outline(0xffffff, diamond(-0.9, size + 0.9, -CLIFF), 2, 0.6);
  for (let i = 0; i < 40; i++) {
    const t = rand() * size;
    const side = rand() < 0.5;
    const pt = side ? p(t, size + 0.45, -CLIFF) : p(size + 0.45, t, -CLIFF);
    pen.ellipse(0x9aa3ab, pt, 6 + rand() * 6, 3 + rand() * 3);
  }

  // barranco de terra com camadas e o gramado por cima
  pen.box(0, 0, -CLIFF, size, size, CLIFF, EARTH, {
    top: GRASS_A,
    edges: false,
  });
  for (const [z, f] of [
    [-7, 1.15],
    [-14, 0.85],
  ] as const) {
    pen.line(shade(EARTH, f), p(0, size, z), p(size, size, z), 3, 0.7);
    pen.line(shade(EARTH, f), p(size, size, z), p(size, 0, z), 3, 0.7);
  }

  // gramado: cada célula com um tom levemente diferente, tufos e flores
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      pen.poly(mix(GRASS_A, GRASS_B, rand()), [
        p(x, y),
        p(x + 1, y),
        p(x + 1, y + 1),
        p(x, y + 1),
      ]);
    }
  }
  const flowers = [0xffffff, 0xffe066, 0xff8fab];
  for (let i = 0; i < size * size * 0.7; i++) {
    const b = p(rand() * size, rand() * size);
    if (rand() < 0.75) {
      pen.line(0x5aa64a, b, { x: b.x - 2, y: b.y - 4 }, 1);
      pen.line(0x5aa64a, b, { x: b.x + 2, y: b.y - 4 }, 1);
      pen.line(0x5aa64a, b, { x: b.x, y: b.y - 5 }, 1);
    } else {
      pen.circle(flowers[Math.floor(rand() * flowers.length)]!, b, 1.4);
    }
  }
  pen.line(0xb5ec9a, p(0, size), p(size, size), 2, 0.8);
  pen.line(0xb5ec9a, p(size, size), p(size, 0), 2, 0.8);

  // ondas: tracinhos brancos que piscam devagar, em dois grupos alternados
  const waves = [
    scene.add.graphics().setDepth(-1),
    scene.add.graphics().setDepth(-1),
  ];
  for (const [i, wg] of waves.entries()) {
    wg.lineStyle(2, 0xffffff, 0.55);
    for (let n = 0; n < 50; n++) {
      let u = 0;
      let v = 0;
      do {
        u = -12 + rand() * (size + 24);
        v = -12 + rand() * (size + 24);
      } while (u > -3 && u < size + 3 && v > -3 && v < size + 3);
      const b = p(u, v, -CLIFF);
      const half = 4 + rand() * 6;
      wg.lineBetween(b.x - half, b.y, b.x + half, b.y);
    }
    scene.tweens.add({
      targets: wg,
      alpha: { from: 0.15, to: 1 },
      duration: 2400,
      delay: i * 1200,
      yoyo: true,
      repeat: -1,
      ease: "Sine.InOut",
    });
  }

  // barquinho indo e voltando na frente da ilha
  const boat = scene.add.graphics().setDepth(0.6);
  boat.fillStyle(0x8d5a32, 1);
  boat.fillPoints(
    [
      { x: -13, y: -2 },
      { x: 13, y: -2 },
      { x: 9, y: 5 },
      { x: -9, y: 5 },
    ].map((q) => new Phaser.Math.Vector2(q.x, q.y)),
    true,
  );
  boat.lineStyle(1.5, 0x4a3020, 1);
  boat.lineBetween(0, -2, 0, -26);
  boat.fillStyle(0xffffff, 1);
  boat.fillTriangle(1, -25, 1, -4, 14, -4);
  boat.fillStyle(0xe74c3c, 1);
  boat.fillTriangle(0, -26, 0, -21, -7, -23.5);
  boat.fillStyle(0xffffff, 0.5);
  boat.fillEllipse(0, 6, 34, 4);
  const from = p(2, size + 3.4, -CLIFF);
  const to = p(size - 2, size + 3.4, -CLIFF);
  boat.setPosition(from.x, from.y);
  scene.tweens.add({
    targets: boat,
    x: to.x,
    y: to.y,
    duration: 30_000,
    yoyo: true,
    repeat: -1,
    ease: "Sine.InOut",
    onYoyo: () => boat.setScale(-1, 1),
    onRepeat: () => boat.setScale(1, 1),
  });

  // nuvens passando por cima de tudo
  const left = p(0, size).x - 700;
  const right = p(size, 0).x + 700;
  const top = p(0, 0).y - 260;
  const bottom = p(size, size).y;
  const clouds = Array.from({ length: 4 }, () => {
    const cloud = scene.add.graphics().setDepth(50_000).setAlpha(0.62);
    const puffs = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < puffs; i++) {
      const x = i * 17 - puffs * 8;
      const r = 12 + rand() * 9;
      cloud.fillStyle(0xdfe9f2, 1);
      cloud.fillCircle(x + 3, 5, r);
      cloud.fillStyle(0xffffff, 1);
      cloud.fillCircle(x, 0, r);
    }
    cloud.setPosition(
      left + rand() * (right - left),
      top + rand() * (bottom - top),
    );
    return { cloud, speed: 6 + rand() * 8 };
  });

  return {
    update(deltaMs: number) {
      for (const c of clouds) {
        c.cloud.x += (c.speed * deltaMs) / 1000;
        if (c.cloud.x > right) c.cloud.x = left;
      }
    },
  };
}
