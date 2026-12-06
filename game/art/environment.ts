import * as Phaser from "phaser";

import { mix, shade } from "@/lib/city/color";
import { seeded } from "@/lib/city/hash";

import { bakeGraphics } from "./bake";
import { IsoPen } from "./pen";

// Cenário em volta da cidade, desenhado por código:
// - o terreno da cidade (onde se constrói), com grama aparada e uma trilha de
//   terra em volta;
// - uma faixa de "mata" fora do terreno: floresta nos fundos, arbustos,
//   pedras, flores e um laguinho na frente (baixos, para não tapar a cidade);
// - barranco de terra, praia, mar com ondas, barquinho e nuvens.

export const WATER_COLOR = 0x4fb0dc;
/** Quantas células de mata existem em volta do terreno construível. */
export const WILD_MARGIN = 4;

const SHALLOW = 0x7fd3ee;
const SAND = 0xf0d9a0;
const EARTH = 0x8b5a2b;
const WILD_A = 0x6cbf58;
const WILD_B = 0x5fb04d;
const LAWN_A = 0x8fd873;
const LAWN_B = 0x84cf68;
const PATH = 0xd9b77e;
const POND = 0x5cc1e6;
export const CLIFF = 22;

export interface Environment {
  update(deltaMs: number): void;
  /** Ponto (mundo) do laguinho, para os patos nadarem. */
  pond: { u: number; v: number; ru: number; rv: number };
}

type Draw = (pen: IsoPen) => void;

export function createEnvironment(
  scene: Phaser.Scene,
  size: number,
): Environment {
  const rand = seeded(20261116);
  const M = WILD_MARGIN;
  const lo = -M;
  const hi = size + M;
  const g = scene.add.graphics().setDepth(0);
  const pen = new IsoPen(g, 0, 0);
  const p = pen.p.bind(pen);
  const diamond = (a: number, b: number, z: number) => [
    p(a, a, z),
    p(b, a, z),
    p(b, b, z),
    p(a, b, z),
  ];

  // ---------- mar raso, praia e barranco ----------
  pen.poly(SHALLOW, diamond(lo - 2.4, hi + 2.4, -CLIFF), 0.85);
  pen.poly(SAND, diamond(lo - 0.9, hi + 0.9, -CLIFF));
  pen.outline(0xffffff, diamond(lo - 0.9, hi + 0.9, -CLIFF), 2, 0.6);
  for (let i = 0; i < 70; i++) {
    const t = lo + rand() * (hi - lo);
    const pt = rand() < 0.5 ? p(t, hi + 0.45, -CLIFF) : p(hi + 0.45, t, -CLIFF);
    pen.ellipse(0x9aa3ab, pt, 6 + rand() * 6, 3 + rand() * 3);
  }
  // conchinhas e estrelas-do-mar na areia
  for (let i = 0; i < 14; i++) {
    const t = lo + rand() * (hi - lo);
    const pt = rand() < 0.5 ? p(t, hi + 0.7, -CLIFF) : p(hi + 0.7, t, -CLIFF);
    pen.circle(rand() < 0.5 ? 0xff8a65 : 0xfff1d6, pt, 2);
  }
  pen.box(lo, lo, -CLIFF, hi - lo, hi - lo, CLIFF, EARTH, {
    top: WILD_A,
    edges: false,
  });
  for (const [z, f] of [
    [-6, 1.18],
    [-13, 0.84],
    [-18, 1.05],
  ] as const) {
    pen.line(shade(EARTH, f), p(lo, hi, z), p(hi, hi, z), 3, 0.7);
    pen.line(shade(EARTH, f), p(hi, hi, z), p(hi, lo, z), 3, 0.7);
  }
  // pedrinhas encravadas no barranco
  for (let i = 0; i < 60; i++) {
    const t = lo + rand() * (hi - lo);
    const z = -4 - rand() * 15;
    const pt = rand() < 0.5 ? p(t, hi, z) : p(hi, t, z);
    pen.ellipse(shade(EARTH, 0.72), pt, 4 + rand() * 4, 2 + rand() * 2, 0.8);
  }

  // ---------- mata: manchas de grama de tons diferentes ----------
  for (let i = 0; i < 260; i++) {
    const c = p(lo + rand() * (hi - lo), lo + rand() * (hi - lo));
    pen.ellipse(
      rand() < 0.5 ? WILD_B : shade(WILD_A, 1.08),
      c,
      40 + rand() * 70,
      20 + rand() * 35,
      0.55,
    );
  }

  drawLawn(pen, size, rand);

  // ---------- objetos da mata (do fundo para a frente) ----------
  const pondSpot = { u: size * 0.22, v: size + 2.3, ru: 1.7, rv: 1.05 };
  const inPond = (u: number, v: number) =>
    ((u - pondSpot.u) / (pondSpot.ru + 0.6)) ** 2 +
      ((v - pondSpot.v) / (pondSpot.rv + 0.6)) ** 2 <
    1;
  const items: { order: number; draw: Draw }[] = [];
  const add = (u: number, v: number, draw: Draw) =>
    items.push({ order: u + v, draw });

  for (let u = lo + 0.5; u < hi; u += 0.85) {
    for (let v = lo + 0.5; v < hi; v += 0.85) {
      const ju = u + (rand() - 0.5) * 0.6;
      const jv = v + (rand() - 0.5) * 0.6;
      if (ju > -1 && jv > -1 && ju < size + 1 && jv < size + 1) continue;
      if (ju < lo + 0.3 || jv < lo + 0.3 || ju > hi - 0.3 || jv > hi - 0.3)
        continue;
      const back = ju < -1 || jv < -1;
      // na frente (perto da tela) só coisas baixas, para não tapar a cidade
      const far = ju > size + 2.6 || jv > size + 2.6;
      const r = rand();
      if (back) {
        if (r < 0.62) add(ju, jv, (q) => forestTree(q, ju, jv, rand()));
        else if (r < 0.8) add(ju, jv, (q) => bushClump(q, ju, jv));
        else if (r < 0.88) add(ju, jv, (q) => rock(q, ju, jv, rand()));
        else if (r < 0.96) add(ju, jv, (q) => flowerPatch(q, ju, jv, rand()));
      } else if (!inPond(ju, jv)) {
        if (far && r < 0.18) add(ju, jv, (q) => forestTree(q, ju, jv, rand()));
        else if (r < 0.45) add(ju, jv, (q) => bushClump(q, ju, jv));
        else if (r < 0.58) add(ju, jv, (q) => rock(q, ju, jv, rand()));
        else if (r < 0.8) add(ju, jv, (q) => flowerPatch(q, ju, jv, rand()));
      }
    }
  }
  items.sort((a, b) => a.order - b.order);
  // o lago é chato (no chão): vai antes de todos os objetos
  pondArt(pen, pondSpot);
  for (const item of items) item.draw(pen);

  // tudo acima é parado: vira imagem (bem mais leve que redesenhar a cada quadro)
  const left0 = p(lo - 2.6, hi + 2.6).x;
  const right0 = p(hi + 2.6, lo - 2.6).x;
  const top0 = p(lo - 2.6, lo - 2.6).y - 70;
  const bottom0 = p(hi + 2.6, hi + 2.6, -CLIFF).y + 8;
  bakeGraphics(scene, g, {
    x: left0,
    y: top0,
    width: right0 - left0,
    height: bottom0 - top0,
  });

  // ---------- ondas ----------
  const waves = [
    scene.add.graphics().setDepth(-1),
    scene.add.graphics().setDepth(-1),
  ];
  for (const [i, wg] of waves.entries()) {
    wg.lineStyle(2, 0xffffff, 0.55);
    for (let n = 0; n < 70; n++) {
      let u = 0;
      let v = 0;
      do {
        u = lo - 14 + rand() * (hi - lo + 28);
        v = lo - 14 + rand() * (hi - lo + 28);
      } while (u > lo - 3 && u < hi + 3 && v > lo - 3 && v < hi + 3);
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

  // ---------- barquinho indo e voltando na frente da ilha ----------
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
  const from = p(lo + 2, hi + 3.4, -CLIFF);
  const to = p(hi - 2, hi + 3.4, -CLIFF);
  boat.setPosition(from.x, from.y);
  scene.tweens.add({
    targets: boat,
    x: to.x,
    y: to.y,
    duration: 40_000,
    yoyo: true,
    repeat: -1,
    ease: "Sine.InOut",
    onYoyo: () => boat.setScale(-1, 1),
    onRepeat: () => boat.setScale(1, 1),
  });

  const clouds = addClouds(scene, rand, lo, hi);

  return {
    pond: pondSpot,
    update: (deltaMs: number) => clouds.update(deltaMs),
  };
}

/** Cores do terreno construível e da faixa em volta dele (muda por cenário). */
export interface LawnStyle {
  path: number;
  lawnA: number;
  lawnB: number;
  tuft: number;
  flowers: readonly number[];
}

export const ISLAND_LAWN: LawnStyle = {
  path: PATH,
  lawnA: LAWN_A,
  lawnB: LAWN_B,
  tuft: 0x5aa64a,
  flowers: [0xffffff, 0xffe066, 0xff8fab, 0xb39ddb],
};

/** Terreno construível (gramado em faixas) e a trilha em volta. */
export function drawLawn(
  pen: IsoPen,
  size: number,
  rand: () => number,
  style: LawnStyle = ISLAND_LAWN,
): void {
  const p = pen.p.bind(pen);
  const diamond = (a: number, b: number, z: number) => [
    p(a, a, z),
    p(b, a, z),
    p(b, b, z),
    p(a, b, z),
  ];
  // ---------- trilha de terra em volta do terreno ----------
  const ring = 0.55;
  pen.poly(style.path, diamond(-ring, size + ring, 0));
  pen.outline(shade(style.path, 0.85), diamond(-ring, size + ring, 0), 2, 0.6);
  for (let i = 0; i < 90; i++) {
    const t = -ring + rand() * (size + 2 * ring);
    const side = Math.floor(rand() * 4);
    const off = -ring * rand();
    const [u, v] =
      side === 0
        ? [t, off]
        : side === 1
          ? [off, t]
          : side === 2
            ? [t, size - off]
            : [size - off, t];
    pen.circle(
      shade(style.path, 0.82 + rand() * 0.25),
      p(u, v),
      1 + rand() * 1.4,
    );
  }

  // ---------- gramado da cidade: faixas de grama aparada ----------
  for (let x = 0; x < size; x++) {
    pen.poly(x % 2 === 0 ? style.lawnA : style.lawnB, [
      p(x, 0),
      p(x + 1, 0),
      p(x + 1, size),
      p(x, size),
    ]);
  }
  for (let i = 0; i < 70; i++) {
    const c = p(1 + rand() * (size - 2), 1 + rand() * (size - 2));
    pen.ellipse(
      mix(style.lawnA, 0xb8ec8f, 0.5),
      c,
      30 + rand() * 40,
      14 + rand() * 18,
      0.25,
    );
  }
  const flowers = style.flowers;
  for (let i = 0; i < size * size * 0.55; i++) {
    const b = p(rand() * size, rand() * size);
    if (rand() < 0.78) tuft(pen, b, style.tuft);
    else pen.circle(flowers[Math.floor(rand() * flowers.length)]!, b, 1.4);
  }
  pen.outline(0xc5f0a6, diamond(0, size, 0), 1.5, 0.7);
}

/** Nuvens passando por cima de tudo (iguais em todos os cenários). */
export function addClouds(
  scene: Phaser.Scene,
  rand: () => number,
  lo: number,
  hi: number,
): { update: (deltaMs: number) => void } {
  const pen = new IsoPen(scene.add.graphics().setVisible(false), 0, 0);
  const p = pen.p.bind(pen);
  // ---------- nuvens ----------
  const left = p(lo, hi).x - 700;
  const right = p(hi, lo).x + 700;
  const top = p(lo, lo).y - 260;
  const bottom = p(hi, hi).y;
  const clouds = Array.from({ length: 5 }, () => {
    const cloud = scene.add.graphics().setDepth(50_000).setAlpha(0.55);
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

// ======================= peças do cenário =======================

export function tuft(
  pen: IsoPen,
  b: { x: number; y: number },
  color: number,
): void {
  pen.line(color, b, { x: b.x - 2, y: b.y - 4 }, 1);
  pen.line(color, b, { x: b.x + 2, y: b.y - 4 }, 1);
  pen.line(color, b, { x: b.x, y: b.y - 5 }, 1);
}

/** Árvore da mata: copa redonda (vários tons) ou pinheiro. */
export function forestTree(pen: IsoPen, u: number, v: number, r: number): void {
  const b = pen.p(u, v);
  const scale = 0.85 + r * 0.45;
  pen.ellipse(
    0x1b3a1f,
    { x: b.x + 6, y: b.y + 1 },
    30 * scale,
    12 * scale,
    0.18,
  );
  if (r < 0.35) {
    // pinheiro
    pen.rect(0x6b4428, b.x - 1.5, b.y - 8 * scale, 3, 8 * scale);
    for (let i = 0; i < 3; i++) {
      const y = b.y - 6 * scale - i * 9 * scale;
      const half = (14 - i * 3.5) * scale;
      const tip = { x: b.x, y: y - 17 * scale };
      pen.tri(0x2f8a52, { x: b.x - half, y }, { x: b.x, y }, tip);
      pen.tri(0x226b3e, { x: b.x, y }, { x: b.x + half, y }, tip);
    }
    return;
  }
  const greens =
    r < 0.8
      ? [0x2f7d38, 0x3f9b45, 0x5cb85c, 0x8fd694]
      : [0x3c7f2c, 0x5a9e31, 0x7cbf3f, 0xb2e070];
  pen.rect(0x6b4428, b.x - 2, b.y - 14 * scale, 4, 14 * scale);
  const c = { x: b.x, y: b.y - 24 * scale };
  pen.circle(
    greens[0]!,
    { x: c.x + 7 * scale, y: c.y + 4 * scale },
    10 * scale,
  );
  pen.circle(
    greens[1]!,
    { x: c.x - 7 * scale, y: c.y + 3 * scale },
    10 * scale,
  );
  pen.circle(greens[1]!, { x: c.x, y: c.y - 5 * scale }, 12 * scale);
  pen.circle(greens[2]!, { x: c.x - 4 * scale, y: c.y - 7 * scale }, 7 * scale);
  pen.circle(
    greens[3]!,
    { x: c.x - 6 * scale, y: c.y - 10 * scale },
    3 * scale,
    0.8,
  );
  // algumas árvores dão frutinhas
  if (r > 0.9) {
    for (const [dx, dy] of [
      [-6, 2],
      [5, -3],
      [1, 5],
    ] as const)
      pen.circle(0xff7043, { x: c.x + dx * scale, y: c.y + dy * scale }, 1.8);
  }
}

export function bushClump(pen: IsoPen, u: number, v: number): void {
  const b = pen.p(u, v);
  pen.ellipse(0x1b3a1f, { x: b.x + 2, y: b.y + 1 }, 20, 7, 0.15);
  pen.circle(0x3e8e41, { x: b.x - 5, y: b.y - 4 }, 5.5);
  pen.circle(0x4caf50, { x: b.x + 4, y: b.y - 4 }, 6);
  pen.circle(0x66bb6a, { x: b.x - 1, y: b.y - 8 }, 5.5);
  pen.circle(0x9be38f, { x: b.x - 3, y: b.y - 10 }, 2, 0.8);
}

export function rock(pen: IsoPen, u: number, v: number, r: number): void {
  const b = pen.p(u, v);
  const s = 0.7 + r * 0.6;
  pen.ellipse(0x1b3a1f, { x: b.x + 2, y: b.y + 1 }, 18 * s, 6 * s, 0.15);
  pen.ellipse(0x8d969e, { x: b.x, y: b.y - 3 * s }, 16 * s, 10 * s);
  pen.ellipse(0xb3bcc4, { x: b.x - 2 * s, y: b.y - 5 * s }, 9 * s, 5 * s);
  if (r > 0.6)
    pen.ellipse(
      0x6fae4a,
      { x: b.x + 3 * s, y: b.y - 6 * s },
      6 * s,
      2.5 * s,
      0.9,
    );
}

export function flowerPatch(
  pen: IsoPen,
  u: number,
  v: number,
  r: number,
): void {
  const colors = [0xff6f91, 0xffc75f, 0xffffff, 0xb39ddb, 0xff8a65];
  const base = pen.p(u, v);
  const color = colors[Math.floor(r * colors.length)]!;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r;
    const b = { x: base.x + Math.cos(a) * 7, y: base.y + Math.sin(a) * 3.5 };
    pen.line(0x4e9a3d, b, { x: b.x, y: b.y - 4 }, 1);
    pen.circle(color, { x: b.x, y: b.y - 5 }, 1.8);
    pen.circle(0xfff59d, { x: b.x, y: b.y - 5 }, 0.6);
  }
}

/** Laguinho com borda de pedras, juncos e vitórias-régias. */
export function pondArt(
  pen: IsoPen,
  spot: { u: number; v: number; ru: number; rv: number },
): void {
  const ring = (ru: number, rv: number, steps = 28) =>
    Array.from({ length: steps }, (_, i) => {
      const a = (i / steps) * Math.PI * 2;
      return pen.p(spot.u + Math.cos(a) * ru, spot.v + Math.sin(a) * rv);
    });
  pen.poly(0x9a8a6e, ring(spot.ru + 0.22, spot.rv + 0.22));
  pen.poly(0x3f9fc7, ring(spot.ru, spot.rv));
  pen.poly(POND, ring(spot.ru * 0.86, spot.rv * 0.82));
  pen.poly(0x9be3f7, ring(spot.ru * 0.35, spot.rv * 0.25), 0.5);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const q = pen.p(
      spot.u + Math.cos(a) * (spot.ru + 0.18),
      spot.v + Math.sin(a) * (spot.rv + 0.18),
    );
    pen.ellipse(i % 2 ? 0xa7adb3 : 0xc4c9ce, q, 7, 4);
  }
  for (const [du, dv] of [
    [-0.6, -0.2],
    [0.5, 0.3],
    [0.1, -0.45],
  ] as const) {
    const q = pen.p(spot.u + du, spot.v + dv);
    pen.ellipse(0x4caf50, q, 9, 4.5);
    pen.tri(POND, q, { x: q.x + 5, y: q.y - 1 }, { x: q.x + 5, y: q.y + 2 });
  }
  pen.circle(0xff8fab, pen.p(spot.u + 0.5, spot.v + 0.3), 1.8);
  // juncos na margem de trás
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * 1.1 + (i / 7) * Math.PI * 0.7;
    const q = pen.p(
      spot.u + Math.cos(a) * (spot.ru + 0.05),
      spot.v + Math.sin(a) * (spot.rv + 0.05),
    );
    pen.line(0x4e7d32, q, { x: q.x - 1, y: q.y - 12 }, 1.5);
    pen.ellipse(0x7b4f2c, { x: q.x - 1, y: q.y - 11 }, 2.4, 5);
  }
}
