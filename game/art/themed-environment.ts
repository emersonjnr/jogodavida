import * as Phaser from "phaser";

import { mix, shade } from "@/lib/city/color";
import { seeded } from "@/lib/city/hash";

import { bakeGraphics } from "./bake";
import {
  addClouds,
  bushClump,
  drawLawn,
  type Environment,
  flowerPatch,
  forestTree,
  type LawnStyle,
  pondArt,
  rock,
  WILD_MARGIN,
} from "./environment";
import { IsoPen } from "./pen";
import type { CityTheme } from "./themes";

// Cenários além da ilha: metrópole, fazenda e deserto. Tudo desenhado por
// código, como o resto do jogo. O terreno de construir é o mesmo; muda o que
// está em volta. Objetos altos só nos fundos (para não tapar a cidade);
// na frente, só coisas baixas.

type Draw = (pen: IsoPen) => void;
type Spot = { u: number; v: number; ru: number; rv: number };

/** Quantas células de cenário existem além da faixa em volta do terreno. */
const OUTER = 5;
/** Quadra: lado do quarteirão e largura da rua entre eles (em células). */
const BLOCK = 2;
const STREET = 0.5;
/** Até onde vai a área reservada em volta do terreno (anel + avenida). */
const RESERVED = 2.1;

interface Ctx {
  scene: Phaser.Scene;
  pen: IsoPen;
  rand: () => number;
  size: number;
  far: number;
  farHi: number;
  pond: Spot;
}

interface Block {
  u: number;
  v: number;
  back: boolean;
}

// ---------------------------------------------------------------------------

export function createThemedEnvironment(
  scene: Phaser.Scene,
  size: number,
  theme: Exclude<CityTheme, "ilha">,
): Environment {
  const rand = seeded(20261206);
  const lo = -WILD_MARGIN;
  const hi = size + WILD_MARGIN;
  const g = scene.add.graphics().setDepth(0);
  const pen = new IsoPen(g, 0, 0);
  const pond: Spot = { u: size * 0.22, v: size + 3.1, ru: 1.15, rv: 0.8 };
  const ctx: Ctx = {
    scene,
    pen,
    rand,
    size,
    far: lo - OUTER,
    farHi: hi + OUTER,
    pond,
  };

  const items: { order: number; draw: Draw }[] = [];
  const add = (u: number, v: number, draw: Draw) =>
    items.push({ order: u + v, draw });

  if (theme === "cidade") metropolis(ctx, add);
  else if (theme === "fazenda") farm(ctx, add);
  else desert(ctx, add);

  items.sort((a, b) => a.order - b.order);
  for (const item of items) item.draw(pen);

  const p = pen.p.bind(pen);
  bakeGraphics(scene, g, {
    x: p(ctx.far, ctx.farHi).x,
    y: p(ctx.far, ctx.far).y - 340,
    width: p(ctx.farHi, ctx.far).x - p(ctx.far, ctx.farHi).x,
    height: p(ctx.farHi, ctx.farHi).y - p(ctx.far, ctx.far).y + 360,
  });

  if (theme === "cidade") traffic(ctx);
  else if (theme === "fazenda") tractors(ctx);
  else tumbleweeds(ctx);

  const clouds = addClouds(scene, rand, lo, hi);
  return { pond, update: (deltaMs) => clouds.update(deltaMs) };
}

// ======================= ajudantes =======================

const diamond = (pen: IsoPen, a: number, b: number, z = 0) => [
  pen.p(a, a, z),
  pen.p(b, a, z),
  pen.p(b, b, z),
  pen.p(a, b, z),
];

const quad = (pen: IsoPen, u0: number, v0: number, u1: number, v1: number) => [
  pen.p(u0, v0),
  pen.p(u1, v0),
  pen.p(u1, v1),
  pen.p(u0, v1),
];

/** Quarteirões em volta da área reservada, na grade de ruas. */
function blocks(ctx: Ctx): Block[] {
  const { size, far, farHi, pond } = ctx;
  const step = BLOCK + STREET;
  const first = Math.floor((far + RESERVED) / step) - 1;
  const last = Math.ceil((farHi + RESERVED) / step);
  const out: Block[] = [];
  for (let i = first; i <= last; i++) {
    for (let j = first; j <= last; j++) {
      const u = -RESERVED + i * step;
      const v = -RESERVED + j * step;
      if (u < far || v < far || u + BLOCK > farHi || v + BLOCK > farHi)
        continue;
      const outside =
        u + BLOCK <= -RESERVED - STREET ||
        v + BLOCK <= -RESERVED - STREET ||
        u >= size + RESERVED ||
        v >= size + RESERVED;
      if (!outside) continue;
      // o laguinho/praça da frente ocupa o seu quarteirão
      const nearPond =
        u < pond.u + pond.ru + 0.3 &&
        u + BLOCK > pond.u - pond.ru - 0.3 &&
        v < pond.v + pond.rv + 0.3 &&
        v + BLOCK > pond.v - pond.rv - 0.3;
      if (nearPond) continue;
      out.push({ u, v, back: u < -1 || v < -1 });
    }
  }
  return out;
}

/** Faixa de chão em volta do terreno (as 4 laterais), de `a` até `b` de distância. */
function band(ctx: Ctx, a: number, b: number, color: number, alpha = 1): void {
  const { pen, size } = ctx;
  pen.poly(color, quad(pen, -b, -b, size + b, -a), alpha);
  pen.poly(color, quad(pen, -b, -a, -a, size + b), alpha);
  pen.poly(color, quad(pen, -b, size + a, size + b, size + b), alpha);
  pen.poly(color, quad(pen, size + a, -b, size + b, size + b), alpha);
}

// ======================= metrópole =======================

const CITY_LAWN: LawnStyle = {
  path: 0xd9d6cf,
  lawnA: 0x8fd873,
  lawnB: 0x84cf68,
  tuft: 0x5aa64a,
  flowers: [0xffffff, 0xffe066, 0xff8fab],
};

const ASPHALT = 0x5d6675;
const SIDEWALK = 0xb9bdc4;

const TOWERS = [
  { wall: 0x7fa6cf, glass: 0xd9efff, top: 0x9dbde0 },
  { wall: 0xd6d0c2, glass: 0x6f93b8, top: 0xe6e1d5 },
  { wall: 0x4f5d70, glass: 0xffe08a, top: 0x66768c },
  { wall: 0xc48a66, glass: 0xf6e7c8, top: 0xd59e7c },
  { wall: 0x9aa4b1, glass: 0xbfe3f5, top: 0xb4bcc7 },
] as const;

function metropolis(ctx: Ctx, add: (u: number, v: number, d: Draw) => void) {
  const { pen, size, rand, far, farHi, pond } = ctx;
  pen.poly(ASPHALT, diamond(pen, far, farHi));
  // calçada larga em volta do terreno e a avenida que contorna tudo
  band(ctx, 0.55, 0.75, SIDEWALK);
  band(ctx, 0.75, 1.95, 0x535b69);
  band(ctx, 1.95, RESERVED, SIDEWALK);
  avenueMarks(ctx);
  drawLawn(pen, size, rand, CITY_LAWN);

  for (const b of blocks(ctx)) {
    pen.poly(SIDEWALK, quad(pen, b.u, b.v, b.u + BLOCK, b.v + BLOCK));
    pen.outline(
      0xe6e8eb,
      quad(pen, b.u, b.v, b.u + BLOCK, b.v + BLOCK),
      1.5,
      0.7,
    );
    const r = rand();
    if (b.back) {
      // dois prédios por quarteirão às vezes, para a silhueta ficar variada
      if (r < 0.3) {
        add(b.u + 0.1, b.v + 0.1, (q) =>
          tower(q, b.u + 0.1, b.v + 0.1, 0.85, 0.85, rand),
        );
        add(b.u + 1.05, b.v + 1.05, (q) =>
          tower(q, b.u + 1.05, b.v + 1.05, 0.85, 0.85, rand),
        );
      } else {
        const w = 1.3 + rand() * 0.45;
        const d = 1.3 + rand() * 0.45;
        const u = b.u + (BLOCK - w) / 2;
        const v = b.v + (BLOCK - d) / 2;
        add(u, v, (q) => tower(q, u, v, w, d, rand));
      }
    } else if (r < 0.55) {
      const u = b.u + 0.2;
      const v = b.v + 0.2;
      add(u, v, (q) => shop(q, u, v, 1.6, 1.6, rand));
    } else {
      // pracinha: árvores em canteiros e bancos
      for (const [du, dv] of [
        [0.5, 0.5],
        [1.5, 0.6],
        [0.7, 1.5],
      ] as const)
        add(b.u + du, b.v + dv, (q) => planter(q, b.u + du, b.v + dv, rand()));
    }
  }

  // postes de luz na calçada da frente
  for (let t = 0.5; t < size; t += 2.5) {
    add(t, size + 0.65, (q) => lamp(q, t, size + 0.65));
    add(size + 0.65, t, (q) => lamp(q, size + 0.65, t));
  }

  // praça com chafariz (os patos nadam aqui)
  pen.poly(
    0xd8d2c6,
    quad(
      pen,
      pond.u - pond.ru - 0.5,
      pond.v - pond.rv - 0.45,
      pond.u + pond.ru + 0.5,
      pond.v + pond.rv + 0.45,
    ),
  );
  pondArt(pen, pond);
  const jet = pen.p(pond.u, pond.v);
  pen.ellipse(0xbfefff, { x: jet.x, y: jet.y - 6 }, 6, 14, 0.7);

  // fileiras de prédios bem no fundo, mais claros (névoa da distância)
  for (let t = far; t < farHi; t += 0.9) {
    const h = 120 + rand() * 200;
    const tint = mix(
      TOWERS[Math.floor(rand() * TOWERS.length)]!.wall,
      0xc9d6e3,
      0.55,
    );
    add(far - 1.2, t, (q) =>
      q.box(far - 1.2, t, 0, 0.8, 0.8, h, tint, { edges: false }),
    );
    add(t, far - 1.2, (q) =>
      q.box(t, far - 1.2, 0, 0.8, 0.8, h, tint, { edges: false }),
    );
  }
}

function avenueMarks(ctx: Ctx): void {
  const { pen, size } = ctx;
  const mid = 1.35;
  for (let t = -1.9; t < size + 1.9; t += 0.6) {
    const a = t;
    const b = t + 0.3;
    for (const [p0, p1] of [
      [pen.p(a, -mid), pen.p(b, -mid)],
      [pen.p(-mid, a), pen.p(-mid, b)],
      [pen.p(a, size + mid), pen.p(b, size + mid)],
      [pen.p(size + mid, a), pen.p(size + mid, b)],
    ] as const)
      pen.line(0xffd54f, p0, p1, 2, 0.9);
  }
  // faixas de pedestre nas quatro esquinas
  for (const [cu, cv] of [
    [-mid, -mid],
    [size + mid, -mid],
    [-mid, size + mid],
    [size + mid, size + mid],
  ] as const) {
    for (let k = -0.5; k <= 0.5; k += 0.2) {
      pen.line(
        0xffffff,
        pen.p(cu + k, cv - 0.55),
        pen.p(cu + k, cv + 0.55),
        3,
        0.75,
      );
    }
  }
}

/** Arranha-céu: caixa com janelas, às vezes um recuo no topo, antena com luz. */
function tower(
  pen: IsoPen,
  u: number,
  v: number,
  w: number,
  d: number,
  rand: () => number,
): void {
  const style = TOWERS[Math.floor(rand() * TOWERS.length)]!;
  const h = 70 + rand() * 170;
  pen.shadow(u, v, w, d);
  pen.box(u, v, 0, w, d, h, style.wall, { top: style.top });
  pen.windows(
    { u, v, z: 0, w, d, h },
    {
      floors: Math.max(5, Math.round(h / 11)),
      left: Math.max(2, Math.round(w * 4)),
      right: Math.max(2, Math.round(d * 3)),
      color: style.glass,
    },
  );
  let top = h;
  if (rand() < 0.45) {
    const k = 0.55 + rand() * 0.2;
    const ch = 16 + rand() * 30;
    pen.box(
      u + (w * (1 - k)) / 2,
      v + (d * (1 - k)) / 2,
      h,
      w * k,
      d * k,
      ch,
      shade(style.wall, 1.05),
      { top: style.top },
    );
    top += ch;
  } else if (rand() < 0.5) {
    pen.cylinder(u + w * 0.3, v + d * 0.3, h, 0.14, 10, 0x8d6e63);
  }
  const tip = pen.p(u + w / 2, v + d / 2, top);
  pen.line(0x37474f, tip, { x: tip.x, y: tip.y - 16 }, 1.5);
  pen.circle(0xff5252, { x: tip.x, y: tip.y - 17 }, 2);
}

/** Lojinha baixa com toldo listrado (fica na frente, não tapa a cidade). */
function shop(
  pen: IsoPen,
  u: number,
  v: number,
  w: number,
  d: number,
  rand: () => number,
): void {
  const walls = [0xf4d6a0, 0xf7b7a3, 0xbfe0c5, 0xc9d7f2, 0xf1e2b8];
  const wall = walls[Math.floor(rand() * walls.length)]!;
  const h = 16 + rand() * 10;
  pen.shadow(u, v, w, d);
  pen.box(u, v, 0, w, d, h, wall, { top: shade(wall, 0.92) });
  pen.windows(
    { u, v, z: 0, w, d, h },
    { floors: 1, left: 3, right: 2, color: 0x8fb8de },
  );
  const awning = [0xe53935, 0x1e88e5, 0x43a047, 0xfb8c00][
    Math.floor(rand() * 4)
  ]!;
  for (let k = 0; k < 6; k++) {
    const a = u + (w / 6) * k;
    pen.onLeft(
      k % 2 ? 0xffffff : awning,
      v + d + 0.06,
      a,
      a + w / 6,
      h * 0.62,
      h * 0.8,
    );
  }
}

function planter(pen: IsoPen, u: number, v: number, r: number): void {
  pen.box(u - 0.18, v - 0.18, 0, 0.36, 0.36, 4, 0x9e9e9e, { top: 0x6d4c41 });
  forestTree(pen, u, v, 0.4 + r * 0.6);
}

function lamp(pen: IsoPen, u: number, v: number): void {
  const b = pen.p(u, v);
  pen.line(0x455a64, b, { x: b.x, y: b.y - 26 }, 2);
  pen.circle(0xfff3c4, { x: b.x, y: b.y - 27 }, 3);
  pen.circle(0xfff8e1, { x: b.x, y: b.y - 27 }, 7, 0.25);
}

/** Carros andando na avenida em volta (vão e voltam pelas duas mãos). */
function traffic(ctx: Ctx): void {
  const { scene, size, rand } = ctx;
  const colors = [
    0xe53935, 0xfdd835, 0x1e88e5, 0xffffff, 0x43a047, 0x8e24aa, 0x212121,
  ];
  const lanes = [
    { along: "u" as const, at: size + 1.0, dir: 1 },
    { along: "u" as const, at: size + 1.65, dir: -1 },
    { along: "v" as const, at: size + 1.0, dir: -1 },
    { along: "v" as const, at: size + 1.65, dir: 1 },
    { along: "u" as const, at: -1.0, dir: -1 },
    { along: "v" as const, at: -1.65, dir: 1 },
  ];
  for (const [i, lane] of lanes.entries()) {
    for (let k = 0; k < 2; k++) {
      const gfx = scene.add.graphics().setDepth(0.6);
      const car = new IsoPen(gfx, 0, 0);
      const color = colors[Math.floor(rand() * colors.length)]!;
      const [w, d] = lane.along === "u" ? [0.55, 0.3] : [0.3, 0.55];
      car.box(-w / 2, -d / 2, 1.5, w, d, 6, color, { top: shade(color, 1.15) });
      car.box(-w / 4, -d / 4, 7.5, w / 2, d / 2, 4, 0xcfe8ff);
      const start = -2.2;
      const end = size + 2.2;
      const [a, b] = lane.dir > 0 ? [start, end] : [end, start];
      const from = lane.along === "u" ? car.p(a, lane.at) : car.p(lane.at, a);
      const to = lane.along === "u" ? car.p(b, lane.at) : car.p(lane.at, b);
      gfx.setPosition(from.x, from.y);
      scene.tweens.add({
        targets: gfx,
        x: to.x,
        y: to.y,
        duration: 16_000 + rand() * 9_000,
        delay: (i * 2 + k) * 1700 + k * 6000,
        repeat: -1,
      });
    }
  }
}

// ======================= fazenda =======================

const FARM_LAWN: LawnStyle = {
  path: 0xc9a26b,
  lawnA: 0x8fd873,
  lawnB: 0x84cf68,
  tuft: 0x5aa64a,
  flowers: [0xffffff, 0xffe066, 0xff8fab, 0xb39ddb],
};

const CROPS = [
  { base: 0xe2c15b, row: 0xc9a443 }, // trigo
  { base: 0x6fae4c, row: 0x4f8a36 }, // soja
  { base: 0x8d6038, row: 0x6f4a2a }, // terra arada
  { base: 0x9ccc65, row: 0x7cb342 }, // milho novo
  { base: 0x7fb24a, row: 0xfdd835 }, // girassol
] as const;

function farm(ctx: Ctx, add: (u: number, v: number, d: Draw) => void) {
  const { pen, size, rand, far, farHi, pond } = ctx;
  pen.poly(0xc8a46a, diamond(pen, far, farHi));
  pen.poly(0x8fc25a, diamond(pen, -RESERVED, size + RESERVED));
  for (let i = 0; i < 80; i++) {
    const c = pen.p(
      -RESERVED + rand() * (size + 2 * RESERVED),
      -RESERVED + rand() * (size + 2 * RESERVED),
    );
    pen.ellipse(
      shade(0x8fc25a, 0.92 + rand() * 0.15),
      c,
      30 + rand() * 40,
      14 + rand() * 20,
      0.5,
    );
  }
  drawLawn(pen, size, rand, FARM_LAWN);

  for (const b of blocks(ctx)) {
    const crop = CROPS[Math.floor(rand() * CROPS.length)]!;
    const field = quad(
      pen,
      b.u + 0.05,
      b.v + 0.05,
      b.u + BLOCK - 0.05,
      b.v + BLOCK - 0.05,
    );
    pen.poly(crop.base, field);
    const alongU = rand() < 0.5;
    for (let k = 0.15; k < BLOCK - 0.1; k += 0.2) {
      const [p0, p1] = alongU
        ? [pen.p(b.u + 0.1, b.v + k), pen.p(b.u + BLOCK - 0.1, b.v + k)]
        : [pen.p(b.u + k, b.v + 0.1), pen.p(b.u + k, b.v + BLOCK - 0.1)];
      pen.line(crop.row, p0, p1, crop.row === 0xfdd835 ? 3 : 2, 0.85);
    }
    pen.outline(0x8d6e63, field, 1, 0.6);
    const r = rand();
    if (b.back) {
      if (r < 0.16)
        add(b.u + 0.4, b.v + 0.4, (q) => barn(q, b.u + 0.4, b.v + 0.4));
      else if (r < 0.28)
        add(b.u + 1, b.v + 1, (q) => silo(q, b.u + 1, b.v + 1));
      else if (r < 0.36)
        add(b.u + 1, b.v + 1, (q) => windmill(q, b.u + 1, b.v + 1));
      else if (r < 0.55)
        add(b.u + 1, b.v + 1, (q) => forestTree(q, b.u + 1, b.v + 1, rand()));
    } else if (r < 0.35) {
      for (const [du, dv] of [
        [0.6, 0.6],
        [1.3, 0.9],
        [0.9, 1.4],
      ] as const)
        add(b.u + du, b.v + dv, (q) => hayBale(q, b.u + du, b.v + dv));
    }
  }

  // cerquinha em volta do terreno e moitas no gramado de fora
  for (let t = -1.8; t < size + 1.8; t += 0.5) {
    for (const [u, v] of [
      [t, size + 1.8],
      [size + 1.8, t],
    ] as const)
      add(u, v, (q) => fencePost(q, u, v));
  }
  for (let i = 0; i < 40; i++) {
    const u = -RESERVED + rand() * (size + 2 * RESERVED);
    const v = -RESERVED + rand() * (size + 2 * RESERVED);
    if (u > -0.8 && v > -0.8 && u < size + 0.8 && v < size + 0.8) continue;
    add(u, v, (q) =>
      rand() < 0.5 ? bushClump(q, u, v) : flowerPatch(q, u, v, rand()),
    );
  }
  pondArt(pen, pond);
}

function barn(pen: IsoPen, u: number, v: number): void {
  pen.shadow(u, v, 1.2, 1);
  pen.box(u, v, 0, 1.2, 1, 30, 0xb83a2e, { top: 0x9c2f25 });
  pen.gableRoof(u, v, 30, 1.2, 1, 18, 0x6d4c41, 0xb83a2e, "u");
  pen.onLeft(0xffffff, v + 1, u + 0.4, u + 0.8, 0, 18);
  pen.onLeft(0x8d2b22, v + 1, u + 0.45, u + 0.75, 0, 16);
}

function silo(pen: IsoPen, u: number, v: number): void {
  pen.cylinder(u, v, 0, 0.35, 46, 0xcfd8dc);
  pen.dome(u, v, 46, 0.35, 0x90a4ae);
}

function windmill(pen: IsoPen, u: number, v: number): void {
  pen.box(u - 0.15, v - 0.15, 0, 0.3, 0.3, 40, 0xeeeeee);
  const hub = pen.p(u, v, 42);
  for (const a of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
    const tip = {
      x: hub.x + Math.cos(a + 0.4) * 20,
      y: hub.y + Math.sin(a + 0.4) * 20,
    };
    pen.line(0x8d6e63, hub, tip, 3);
  }
  pen.circle(0x5d4037, hub, 3);
}

function hayBale(pen: IsoPen, u: number, v: number): void {
  const b = pen.p(u, v);
  pen.ellipse(0x1b3a1f, { x: b.x + 3, y: b.y + 1 }, 18, 7, 0.15);
  pen.rect(0xe0b84f, b.x - 8, b.y - 10, 16, 10);
  pen.ellipse(0xf0cc63, { x: b.x - 8, y: b.y - 5 }, 6, 10);
  pen.ellipse(0xc9a03e, { x: b.x - 8, y: b.y - 5 }, 3, 6);
}

function fencePost(pen: IsoPen, u: number, v: number): void {
  const b = pen.p(u, v);
  pen.line(0x8d6e63, b, { x: b.x, y: b.y - 9 }, 2);
  const next = v > u ? pen.p(u + 0.5, v) : pen.p(u, v + 0.5);
  pen.line(0xa1887f, { x: b.x, y: b.y - 7 }, { x: next.x, y: next.y - 7 }, 1.5);
  pen.line(0xa1887f, { x: b.x, y: b.y - 3 }, { x: next.x, y: next.y - 3 }, 1.5);
}

/** Tratores indo e voltando nas estradinhas de terra da frente. */
function tractors(ctx: Ctx): void {
  const { scene, size } = ctx;
  for (const [i, lane] of [
    { along: "u" as const, at: size + RESERVED + 0.25 },
    { along: "v" as const, at: size + RESERVED + 0.25 },
  ].entries()) {
    const gfx = scene.add.graphics().setDepth(0.6);
    const t = new IsoPen(gfx, 0, 0);
    t.box(-0.25, -0.18, 3, 0.5, 0.36, 8, 0x2e7d32, { top: 0x43a047 });
    t.box(-0.05, -0.12, 11, 0.22, 0.24, 9, 0xffffff, { top: 0x2e7d32 });
    const w0 = t.p(-0.2, 0.18);
    const w1 = t.p(0.22, 0.18);
    t.circle(0x212121, { x: w0.x, y: w0.y - 2 }, 6);
    t.circle(0x212121, { x: w1.x, y: w1.y - 1 }, 4);
    const [a, b] = [-RESERVED, size + RESERVED];
    const from = lane.along === "u" ? t.p(a, lane.at) : t.p(lane.at, a);
    const to = lane.along === "u" ? t.p(b, lane.at) : t.p(lane.at, b);
    gfx.setPosition(from.x, from.y);
    scene.tweens.add({
      targets: gfx,
      x: to.x,
      y: to.y,
      duration: 45_000,
      delay: i * 9_000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.InOut",
      onYoyo: () => gfx.setScale(-1, 1),
      onRepeat: () => gfx.setScale(1, 1),
    });
  }
}

// ======================= deserto =======================

const DESERT_LAWN: LawnStyle = {
  path: 0xd2b07a,
  lawnA: 0x93d36b,
  lawnB: 0x88c960,
  tuft: 0x5e9e3f,
  flowers: [0xffffff, 0xff8a65, 0xffd54f],
};

const SAND = 0xe6c487;

function desert(ctx: Ctx, add: (u: number, v: number, d: Draw) => void) {
  const { pen, size, rand, far, farHi, pond } = ctx;
  pen.poly(SAND, diamond(pen, far, farHi));
  // dunas: manchas claras com sombra embaixo
  for (let i = 0; i < 140; i++) {
    const u = far + rand() * (farHi - far);
    const v = far + rand() * (farHi - far);
    if (u > -1 && v > -1 && u < size + 1 && v < size + 1) continue;
    const c = pen.p(u, v);
    const w = 60 + rand() * 90;
    pen.ellipse(0xd4ae6e, { x: c.x + 6, y: c.y + 6 }, w, w * 0.32, 0.45);
    pen.ellipse(0xf0d39c, c, w, w * 0.3, 0.7);
  }
  band(ctx, 0.55, 1.1, mix(SAND, 0xffffff, 0.25), 0.8);
  drawLawn(pen, size, rand, DESERT_LAWN);

  const step = 0.95;
  for (let u = far + 0.4; u < farHi; u += step) {
    for (let v = far + 0.4; v < farHi; v += step) {
      const ju = u + (rand() - 0.5) * 0.7;
      const jv = v + (rand() - 0.5) * 0.7;
      if (ju > -1.3 && jv > -1.3 && ju < size + 1.3 && jv < size + 1.3)
        continue;
      if (
        Math.abs(ju - pond.u) < pond.ru + 1.2 &&
        Math.abs(jv - pond.v) < pond.rv + 1.2
      )
        continue;
      const back = ju < -1.3 || jv < -1.3;
      const r = rand();
      if (back) {
        if (r < 0.1) add(ju, jv, (q) => mesa(q, ju, jv, rand));
        else if (r < 0.32)
          add(ju, jv, (q) => saguaro(q, ju, jv, 0.9 + rand() * 0.5));
        else if (r < 0.42) add(ju, jv, (q) => rock(q, ju, jv, rand()));
        else if (r < 0.52) add(ju, jv, (q) => dryBush(q, ju, jv));
      } else if (r < 0.14) add(ju, jv, (q) => saguaro(q, ju, jv, 0.55));
      else if (r < 0.26) add(ju, jv, (q) => dryBush(q, ju, jv));
      else if (r < 0.32) add(ju, jv, (q) => rock(q, ju, jv, rand() * 0.5));
    }
  }

  // oásis: lago com coqueiros em volta
  pen.ellipse(
    0x9ccc65,
    pen.p(pond.u, pond.v),
    (pond.ru + 0.9) * 64,
    (pond.rv + 0.9) * 32,
    0.9,
  );
  pondArt(pen, pond);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * 0.9 + (i / 5) * Math.PI * 1.3;
    const u = pond.u + Math.cos(a) * (pond.ru + 0.45);
    const v = pond.v + Math.sin(a) * (pond.rv + 0.45);
    add(u, v, (q) => palm(q, u, v, i));
  }
}

function mesa(pen: IsoPen, u: number, v: number, rand: () => number): void {
  const w = 1.2 + rand() * 1.2;
  const d = 1 + rand() * 1;
  let z = 0;
  const layers = 2 + Math.floor(rand() * 3);
  for (let i = 0; i < layers; i++) {
    const k = 1 - i * 0.18;
    const h = 18 + rand() * 18;
    const color = i % 2 ? 0xc4703f : 0xb45f33;
    pen.box(
      u + (w * (1 - k)) / 2,
      v + (d * (1 - k)) / 2,
      z,
      w * k,
      d * k,
      h,
      color,
      { top: 0xd98a52, edges: false },
    );
    z += h;
  }
}

function saguaro(pen: IsoPen, u: number, v: number, s: number): void {
  const b = pen.p(u, v);
  pen.ellipse(0x7a5a2e, { x: b.x + 4, y: b.y + 1 }, 16 * s, 5 * s, 0.2);
  const green = 0x4f8f3a;
  pen.rect(green, b.x - 3 * s, b.y - 38 * s, 6 * s, 38 * s);
  pen.circle(green, { x: b.x, y: b.y - 38 * s }, 3 * s);
  pen.rect(green, b.x - 11 * s, b.y - 22 * s, 8 * s, 4 * s);
  pen.rect(green, b.x - 11 * s, b.y - 32 * s, 4 * s, 12 * s);
  pen.circle(green, { x: b.x - 9 * s, y: b.y - 32 * s }, 2 * s);
  pen.rect(green, b.x + 3 * s, b.y - 16 * s, 7 * s, 4 * s);
  pen.rect(green, b.x + 7 * s, b.y - 26 * s, 4 * s, 12 * s);
  pen.circle(green, { x: b.x + 9 * s, y: b.y - 26 * s }, 2 * s);
  pen.line(
    0x7cc05e,
    { x: b.x - 1 * s, y: b.y - 36 * s },
    { x: b.x - 1 * s, y: b.y - 2 * s },
    1,
    0.7,
  );
}

function dryBush(pen: IsoPen, u: number, v: number): void {
  const b = pen.p(u, v);
  for (let i = -3; i <= 3; i++)
    pen.line(0x9c7b4a, b, { x: b.x + i * 2.5, y: b.y - 7 + Math.abs(i) }, 1);
}

function palm(pen: IsoPen, u: number, v: number, i: number): void {
  const b = pen.p(u, v);
  const lean = i % 2 ? 6 : -6;
  for (let k = 0; k < 8; k++) {
    const t = k / 7;
    pen.ellipse(
      k % 2 ? 0x8d6e63 : 0x795548,
      { x: b.x + lean * t * t, y: b.y - t * 40 },
      6,
      4,
    );
  }
  const top = { x: b.x + lean, y: b.y - 42 };
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    const tip = { x: top.x + Math.cos(a) * 20, y: top.y + Math.sin(a) * 8 + 6 };
    const side = {
      x: top.x + Math.cos(a + 0.35) * 12,
      y: top.y + Math.sin(a + 0.35) * 5 + 2,
    };
    pen.tri(k % 2 ? 0x2e7d32 : 0x43a047, top, side, tip);
  }
  pen.circle(0x6d4c41, { x: top.x, y: top.y + 2 }, 2.5);
}

/** Rolos de capim seco atravessando o deserto da frente. */
function tumbleweeds(ctx: Ctx): void {
  const { scene, size, rand } = ctx;
  for (let i = 0; i < 3; i++) {
    const gfx = scene.add.graphics().setDepth(0.6);
    gfx.lineStyle(1.5, 0xa1824a, 1);
    for (let k = 0; k < 6; k++)
      gfx.strokeCircle((rand() - 0.5) * 4, (rand() - 0.5) * 4, 5 + rand() * 3);
    const pen = new IsoPen(gfx, 0, 0);
    const at = size + 1.6 + i * 1.2;
    const from = pen.p(-3, at);
    const to = pen.p(size + 6, at);
    gfx.setPosition(from.x, from.y - 6);
    scene.tweens.add({
      targets: gfx,
      x: to.x,
      y: to.y - 6,
      angle: 720,
      duration: 22_000 + rand() * 8_000,
      delay: i * 7_000,
      repeat: -1,
    });
  }
}
