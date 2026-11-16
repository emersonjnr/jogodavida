import { shade } from "@/lib/city/color";
import { seeded } from "@/lib/city/hash";
import type { Point } from "@/lib/city/iso";
import type { RoadLinks } from "@/lib/city/roads";

import type { IsoPen } from "./pen";

// Arte de todas as construções, desenhada por código (sem imagens de terceiros).
// Cada tipo tem 5 níveis que contam uma história de evolução, seguindo a
// tabela de carreiras do PROMPT (ex.: Horta → Milharal → Celeiro → Silo).
//
// Regra de ouro do isométrico: desenhar SEMPRE do fundo para a frente
// (menor u+v primeiro), porque o que é desenhado depois fica por cima.

export interface ArtResult {
  /** Altura total em pixels (usada para saber se o toque acertou o prédio). */
  height: number;
  /** Pontos de onde sai fumaça (chaminés). */
  smoke: Point[];
  /** Pontos que brilham de vez em quando (ouro, moedas). */
  sparkle: Point[];
}

export interface ArtContext {
  /** Número estável por construção: varia cores e detalhes. */
  seed: number;
  /** Conexões da rua com os vizinhos (só para ruas). */
  links: RoadLinks | null;
  /** Variedade (ex.: "coffee" numa fazenda, estilo de um prédio comercial). */
  variety?: string | undefined;
  /** Densidade visual 0,2–1 (vem da quantidade de cotas; só aparência). */
  density?: number | undefined;
}

const C = {
  door: 0x7a4b2a,
  glass: 0x8fd0f0,
  glassDark: 0x4f8fb8,
  brick: 0xb5523b,
  stone: 0xb9b2a5,
  stoneLight: 0xd9d3c7,
  marble: 0xf3efe4,
  steel: 0x7f8c99,
  steelTop: 0xa3afbb,
  gold: 0xf2c14e,
  dark: 0x2d3640,
  roofGrey: 0x7b8794,
  wood: 0x9b6a3c,
  woodTop: 0xb98450,
  soil: 0x8a5a33,
  soilDark: 0x6e4526,
  stalk: 0x5b8f2e,
  leaf: 0x6fb83a,
  leafDark: 0x4e8f28,
  cob: 0xf6c945,
  tassel: 0xd8b26a,
  barnRed: 0xb8382c,
  barnRoof: 0x5d6670,
  silo: 0xc7cdd3,
  trunk: 0x7b5233,
  white: 0xffffff,
  asphalt: 0x5d6168,
  sidewalk: 0xd8d4cb,
  stripe: 0xf5d04e,
} as const;

const PATH_SAND = 0xe3c896;

const ROOFS = [0xd9534f, 0x3f7cc0, 0x8e5ea2, 0x2f8f6b, 0xe07b39] as const;
const WALLS = [0xf6e7c8, 0xf3d6c6, 0xe6efdc, 0xf7f0e3, 0xdfe8f1] as const;
const AWNINGS = [0xe74c3c, 0x27ae60, 0x2e86de, 0xf39c12] as const;

function pick<T>(list: readonly T[], n: number): T {
  return list[n % list.length]!;
}

export function drawBuilding(
  pen: IsoPen,
  type: string,
  level: number,
  ctx: ArtContext,
): ArtResult {
  switch (type) {
    case "vault":
      return drawVault(pen, level);
    case "garden":
      return drawFarm(
        pen,
        level,
        ctx.seed,
        ctx.variety ?? "corn",
        ctx.density ?? 1,
      );
    case "grove":
      return drawGrove(pen, level, ctx.seed, ctx.density ?? 1);
    case "office":
      return drawOffice(pen, level, ctx.seed, ctx.variety ?? "glass");
    case "seedling":
      return drawSeedling(pen, ctx.seed);
    case "house":
      return drawHouse(pen, level, ctx.seed);
    case "stall":
      return drawShop(pen, level, ctx.seed);
    case "tree":
      return drawTree(pen, ctx.seed);
    case "road":
      return drawRoad(pen, ctx.links);
    case "plaza":
      return drawPlaza(pen);
    case "park":
      return drawPark(pen, ctx.seed);
    case "statue":
      return drawStatue(pen);
    default:
      pen.shadow(0.25, 0.25, 0.5, 0.5);
      pen.box(0.25, 0.25, 0, 0.5, 0.5, 14, 0x9ca3af);
      return { height: 16, smoke: [], sparkle: [] };
  }
}

// ======================= CASA (Construtor: FIIs) =======================

function drawHouse(pen: IsoPen, level: number, seed: number): ArtResult {
  const roof = pick(ROOFS, seed);
  const wall = pick(WALLS, seed >>> 4);
  const p = pen.p.bind(pen);
  const smoke: Point[] = [];

  if (level <= 3) {
    const s = level === 1 ? 0.24 : 0.14;
    const w = 1 - 2 * s;
    const h = level === 1 ? 15 : level === 2 ? 19 : 32;
    const front = s + w;
    pen.shadow(s, s, w, w);
    if (level >= 2) {
      // caminho de pedra até a porta
      pen.poly(C.stoneLight, [
        p(0.44, front, 0),
        p(0.6, front, 0),
        p(0.6, 1, 0),
        p(0.44, 1, 0),
      ]);
    }
    pen.box(s, s, 0, w, w, h, wall);
    pen.onLeft(C.door, front, 0.43, 0.59, 0, Math.min(h * 0.62, 11));
    pen.circle(C.gold, p(0.56, front, 5), 0.8);
    const floors = level === 3 ? 2 : 1;
    pen.windows(
      { u: s, v: s, z: 0, w, d: w, h },
      {
        floors,
        left: level === 1 ? 0 : 2,
        right: level === 1 ? 1 : 2,
        color: C.glass,
        from: 0,
      },
    );
    if (level === 3) {
      // varanda no andar de cima
      pen.box(s + 0.08, front, 15, w - 0.16, 0.08, 2, C.stoneLight);
      pen.line(
        C.white,
        p(s + 0.08, front + 0.08, 22),
        p(front - 0.08, front + 0.08, 22),
        1.5,
      );
    }
    const rh = level === 1 ? 12 : 13;
    if (level === 3) pen.hipRoof(s, s, h, w, w, rh, roof);
    else pen.gableRoof(s, s, h, w, w, rh, roof, wall, "u");
    // chaminé com fumaça
    const cu = s + w * 0.68;
    const cv = s + w * 0.2;
    pen.box(cu, cv, h + rh * 0.35, 0.09, 0.09, rh * 0.75 + 4, C.brick);
    smoke.push(p(cu + 0.045, cv + 0.045, h + rh * 1.1 + 6));
    if (level >= 2) {
      bush(pen, 0.92, 0.16);
      bush(pen, 0.16, 0.93);
      flowerBed(pen, 0.72, 0.94, seed);
    }
    return { height: h + rh + 10, smoke, sparkle: [] };
  }

  if (level === 4) {
    // Prédio residencial de tijolinho com caixa d'água
    const h = 62;
    pen.shadow(0.1, 0.1, 0.8, 0.8);
    pen.box(0.1, 0.1, 0, 0.8, 0.8, h, 0xc8745a, { top: 0xb0604a });
    pen.windows(
      { u: 0.1, v: 0.1, z: 6, w: 0.8, d: 0.8, h: h - 6 },
      { floors: 5, left: 3, right: 3, color: C.glass },
    );
    pen.onLeft(C.glassDark, 0.9, 0.4, 0.6, 0, 9);
    pen.box(0.08, 0.08, h, 0.84, 0.84, 3, 0xe2d2c0, { top: 0x9c5643 });
    pen.cylinder(0.32, 0.32, h + 3, 6, 9, 0xd4dbe1);
    pen.box(0.62, 0.55, h + 3, 0.14, 0.14, 5, C.steel);
    return { height: h + 14, smoke, sparkle: [] };
  }

  // Edifício envidraçado com antena
  const h = 94;
  pen.shadow(0.1, 0.1, 0.8, 0.8);
  pen.box(0.1, 0.1, 0, 0.8, 0.8, 10, 0x4a5563);
  pen.onLeft(C.glass, 0.9, 0.2, 0.8, 1, 8);
  pen.box(0.12, 0.12, 10, 0.76, 0.76, h - 10, 0x6aa7d6, { top: 0x9cc9ea });
  for (let f = 0; f < 11; f++) {
    const z = 10 + f * 7.6;
    pen.onLeft(0xffffff, 0.88, 0.12, 0.88, z, z + 1, 0.35);
    pen.onRight(0xffffff, 0.88, 0.12, 0.88, z, z + 1, 0.25);
  }
  pen.onLeft(0xffffff, 0.88, 0.16, 0.3, 12, h - 4, 0.18);
  pen.box(0.25, 0.25, h, 0.5, 0.5, 7, 0x4a5563);
  const tip = p(0.5, 0.5, h + 7);
  pen.line(C.dark, tip, { x: tip.x, y: tip.y - 18 }, 1.5);
  pen.circle(0xff3b30, { x: tip.x, y: tip.y - 18 }, 2);
  return { height: h + 26, smoke, sparkle: [] };
}

// ======================= COFRE (Poupador: Tesouro Selic) =======================

function drawVault(pen: IsoPen, level: number): ArtResult {
  const p = pen.p.bind(pen);
  const sparkle: Point[] = [];

  if (level <= 2) {
    const big = level === 2;
    pen.shadow(0.16, 0.16, 0.68, 0.68);
    pen.box(0.16, 0.16, 0, 0.68, 0.68, 4, C.stone);
    const s = big ? 0.22 : 0.28;
    const w = 1 - 2 * s;
    const h = big ? 26 : 20;
    const f = s + w;
    pen.box(s, s, 4, w, w, h, C.steel, { top: C.steelTop });
    for (const z of [4, 4 + h - 2]) {
      pen.onLeft(C.gold, f, s, f, z, z + 2);
      pen.onRight(shade(C.gold, 0.8), f, s, f, z, z + 2);
    }
    pen.onLeft(shade(C.steel, 0.72), f, s + 0.05, f - 0.05, 8, 4 + h - 4);
    const dial = p(s + w / 2, f, 4 + h / 2);
    pen.ellipse(C.dark, dial, 11, 12);
    pen.ellipse(C.gold, dial, 7, 8);
    pen.ellipse(C.dark, dial, 2.5, 2.5);
    pen.line(
      C.steelTop,
      p(f - 0.1, f, 4 + h * 0.35),
      p(f - 0.1, f, 4 + h * 0.65),
      2,
    );
    coinStack(pen, 0.86, 0.72, big ? 4 : 3);
    if (big) {
      coinStack(pen, 0.2, 0.9, 3);
      coinStack(pen, 0.36, 0.92, 2);
    }
    sparkle.push(p(s + w / 2, s + w / 2, 4 + h + 4), p(0.86, 0.72, 14));
    return { height: 4 + h + 6, smoke: [], sparkle };
  }

  // Prefeitura (3), Prefeitura com cúpula (4), Banco Municipal (5)
  const bank = level === 5;
  const h = bank ? 34 : 24;
  pen.shadow(0.06, 0.06, 0.88, 0.88);
  pen.box(0.06, 0.06, 0, 0.88, 0.88, 4, C.stoneLight);
  pen.box(0.16, 0.12, 4, 0.68, 0.64, h, C.marble);
  pen.windows(
    { u: 0.16, v: 0.12, z: 4, w: 0.68, d: 0.64, h },
    { floors: 2, left: 0, right: 2, color: C.glass },
  );
  pen.onLeft(C.door, 0.76, 0.42, 0.58, 4, 4 + h * 0.55);
  pen.hipRoof(0.16, 0.12, 4 + h, 0.68, 0.64, 8, C.roofGrey);
  if (level >= 4) {
    const domeColor = bank ? C.gold : 0x5fa8a0;
    pen.cylinder(0.5, 0.44, 4 + h + 4, 10, 7, C.marble);
    pen.dome(0.5, 0.44, 4 + h + 11, 10, domeColor);
    if (bank) sparkle.push(p(0.5, 0.44, 4 + h + 22));
  } else {
    // mastro com bandeira
    const base = p(0.5, 0.44, 4 + h + 6);
    pen.line(C.dark, base, { x: base.x, y: base.y - 22 }, 1.5);
    pen.poly(0x2e9e5b, [
      { x: base.x, y: base.y - 22 },
      { x: base.x + 13, y: base.y - 19 },
      { x: base.x, y: base.y - 15 },
    ]);
  }
  // colunas do pórtico
  for (const cu of [0.2, 0.36, 0.52, 0.68])
    pen.box(cu, 0.8, 4, 0.07, 0.07, h, C.white);
  pen.box(0.15, 0.76, 4 + h, 0.7, 0.14, 4, C.marble);
  pen.poly(shade(C.marble, 0.92), [
    p(0.15, 0.9, 8 + h),
    p(0.85, 0.9, 8 + h),
    p(0.5, 0.9, 8 + h + 11),
  ]);
  pen.outline(
    shade(C.marble, 0.7),
    [p(0.15, 0.9, 8 + h), p(0.85, 0.9, 8 + h), p(0.5, 0.9, 8 + h + 11)],
    1,
    0.6,
  );
  if (bank) {
    pen.circle(C.gold, p(0.5, 0.9, 8 + h + 4.5), 2.5);
    coinStack(pen, 0.97, 0.3, 3);
    coinStack(pen, 0.97, 0.55, 4);
    sparkle.push(p(0.97, 0.55, 14));
  }
  return { height: 4 + h + (level >= 4 ? 26 : 30), smoke: [], sparkle };
}

function coinStack(pen: IsoPen, u: number, v: number, n: number): void {
  for (let i = 0; i < n; i++) pen.cylinder(u, v, i * 2.6, 4, 2.6, C.gold);
}

// ======================= FAZENDA (Fazendeiro: agro) =======================

function drawFarm(
  pen: IsoPen,
  level: number,
  seed: number,
  crop: string,
  density: number,
): ArtResult {
  const rand = seeded(seed);
  const smoke: Point[] = [];
  // Mais cotas = plantação mais cheia (só aparência; decisão 020).
  let step = 0.46 - 0.16 * Math.min(1, Math.max(0.2, density));
  if (crop === "orange") step = Math.max(step, 0.46);
  const grow = (u: number, v: number, stage: number) =>
    plant(pen, u, v, stage, crop, rand);

  if (level <= 3) {
    soil(pen, 0.08, 0.08, 1.84, 1.84);
    if (level === 3) fenceBack(pen, 0.04, 0.04, 1.92, 1.92);
    for (const s of plantGrid(0.08, 0.08, 1.84, 1.84, step)) {
      if (level === 1) {
        if (Math.round(s.v / step) % 2 === 0) cabbage(pen, s.u, s.v);
        else carrot(pen, s.u, s.v);
      } else {
        grow(s.u, s.v, level === 2 ? 0.5 : 0.95 + rand() * 0.05);
      }
    }
    if (level === 3) {
      scarecrow(pen, 1.0, 1.0);
      fenceFront(pen, 0.04, 0.04, 1.92, 1.92);
    }
    return {
      height: level === 1 ? 10 : level === 2 ? 22 : 36,
      smoke,
      sparkle: [],
    };
  }

  // Celeiro (4) e Silo (5): construção ao fundo + plantação na frente
  barn(pen, 0, 0, 1, 1);
  soil(pen, 0.06, 1.06, 0.88, 0.88);
  const left = plantGrid(0.06, 1.06, 0.88, 0.88, step);
  if (level === 5) {
    pen.shadow(1.15, 0.15, 0.7, 0.7);
    pen.cylinder(1.5, 0.5, 0, 13, 46, C.silo);
    for (const z of [12, 24, 36]) {
      const c = pen.p(1.5, 0.5, z);
      pen.ellipse(shade(C.silo, 0.75), c, 26, 4, 0.6);
    }
    pen.dome(1.5, 0.5, 46, 13, 0xa9b2bb);
  } else {
    soil(pen, 1.06, 0.06, 0.88, 0.88);
    for (const s of plantGrid(1.06, 0.06, 0.88, 0.88, step))
      grow(s.u, s.v, 0.95);
  }
  for (const s of left) grow(s.u, s.v, 0.95);
  soil(pen, 1.06, 1.06, 0.88, 0.88);
  for (const s of plantGrid(1.06, 1.06, 0.88, 0.88, step)) grow(s.u, s.v, 0.95);
  return { height: level === 5 ? 64 : 40, smoke, sparkle: [] };
}

/** Planta da variedade escolhida (o "espelho" do ativo). */
function plant(
  pen: IsoPen,
  u: number,
  v: number,
  stage: number,
  crop: string,
  rand: () => number,
): void {
  switch (crop) {
    case "soy":
      return soy(pen, u, v, stage, rand);
    case "coffee":
      return coffee(pen, u, v, stage, rand);
    case "orange":
      return orangeTree(pen, u, v, stage, rand);
    default:
      return corn(pen, u, v, stage);
  }
}

/** Soja: moita baixa e cheia, com vagens quando madura. */
function soy(
  pen: IsoPen,
  u: number,
  v: number,
  stage: number,
  rand: () => number,
): void {
  const b = pen.p(u, v);
  const r = 3 + 3 * stage;
  pen.circle(0x3f8a2c, { x: b.x - r * 0.6, y: b.y - r * 0.8 }, r * 0.8);
  pen.circle(0x5aa83a, { x: b.x + r * 0.5, y: b.y - r * 0.9 }, r * 0.8);
  pen.circle(0x7cc456, { x: b.x, y: b.y - r * 1.4 }, r * 0.75);
  if (stage >= 0.7) {
    for (let i = 0; i < 3; i++) {
      pen.ellipse(
        0xc9b36a,
        { x: b.x - 3 + rand() * 6, y: b.y - r * (0.6 + rand()) },
        2,
        4,
      );
    }
  }
}

/** Café: arbusto em cone, verde-escuro, com frutinhas vermelhas quando maduro. */
function coffee(
  pen: IsoPen,
  u: number,
  v: number,
  stage: number,
  rand: () => number,
): void {
  const b = pen.p(u, v);
  const h = 8 + 14 * stage;
  pen.tri(
    0x2f6b2f,
    { x: b.x - 6, y: b.y - 1 },
    { x: b.x, y: b.y - 1 },
    { x: b.x, y: b.y - h },
  );
  pen.tri(
    0x245a26,
    { x: b.x, y: b.y - 1 },
    { x: b.x + 6, y: b.y - 1 },
    { x: b.x, y: b.y - h },
  );
  if (stage >= 0.7) {
    for (let i = 0; i < 5; i++) {
      pen.circle(
        rand() < 0.7 ? 0xc0392b : 0x7cb342,
        { x: b.x - 4 + rand() * 8, y: b.y - 3 - rand() * (h - 6) },
        1.3,
      );
    }
  }
}

/** Laranjeira: arvorezinha com copa redonda e laranjas. */
function orangeTree(
  pen: IsoPen,
  u: number,
  v: number,
  stage: number,
  rand: () => number,
): void {
  const b = pen.p(u, v);
  const h = 6 + 8 * stage;
  const r = 4 + 5 * stage;
  pen.ellipse(0x1b3a1f, { x: b.x + 2, y: b.y }, r * 2.2, r * 0.8, 0.15);
  pen.line(C.trunk, b, { x: b.x, y: b.y - h }, 2.5);
  pen.circle(0x2e7d32, { x: b.x + 1.5, y: b.y - h - r * 0.6 }, r);
  pen.circle(0x43a047, { x: b.x - 1, y: b.y - h - r * 0.8 }, r * 0.85);
  if (stage >= 0.7) {
    for (let i = 0; i < 5; i++) {
      pen.circle(
        0xfb8c00,
        { x: b.x - r + rand() * r * 2, y: b.y - h - r * (0.2 + rand() * 1.1) },
        1.6,
      );
    }
  }
}

/** Bosque (ETF): várias espécies juntas, representando a diversificação. Mais nível = mais árvores. */
function drawGrove(
  pen: IsoPen,
  level: number,
  seed: number,
  density: number,
): ArtResult {
  const rand = seeded(seed);
  const p = pen.p.bind(pen);
  pen.poly(0x6fbf5a, [
    p(0.05, 0.05),
    p(1.95, 0.05),
    p(1.95, 1.95),
    p(0.05, 1.95),
  ]);
  // trilha de terra no meio
  pen.poly(
    0xd9c08a,
    [p(0.9, 0.05), p(1.1, 0.05), p(1.1, 1.95), p(0.9, 1.95)],
    0.8,
  );
  const count = Math.round((3 + level * 3) * (0.6 + 0.4 * density));
  const spots = Array.from({ length: count }, () => ({
    u: 0.2 + rand() * 1.6,
    v: 0.2 + rand() * 1.6,
  }))
    .filter((s) => s.u < 0.85 || s.u > 1.15)
    .sort((a, b) => a.u + a.v - (b.u + b.v));
  const kinds = [0x3a8f3e, 0x2e7d4f, 0xf29bbd, 0x7cb342, 0xe0a030];
  for (const [i, s] of spots.entries()) {
    const b = p(s.u, s.v);
    const color = kinds[(seed + i) % kinds.length]!;
    const size = 5 + rand() * 3 + level;
    pen.ellipse(0x1b3a1f, { x: b.x + 3, y: b.y }, size * 2, size * 0.7, 0.15);
    pen.line(C.trunk, b, { x: b.x, y: b.y - 7 }, 2);
    if (color === 0x2e7d4f) {
      pen.tri(
        color,
        { x: b.x - size, y: b.y - 5 },
        { x: b.x + size, y: b.y - 5 },
        { x: b.x, y: b.y - 5 - size * 2.4 },
      );
    } else {
      pen.circle(color, { x: b.x, y: b.y - 7 - size * 0.8 }, size);
      pen.circle(
        0xffffff,
        { x: b.x - size * 0.35, y: b.y - 7 - size * 1.2 },
        size * 0.25,
        0.3,
      );
    }
  }
  if (level >= 4) {
    // banco de praça e poste
    pen.box(1.2, 1.6, 0, 0.3, 0.08, 4, C.wood);
    const lamp = p(0.8, 1.7);
    pen.line(C.dark, lamp, { x: lamp.x, y: lamp.y - 20 }, 1.5);
    pen.circle(0xfff3b0, { x: lamp.x, y: lamp.y - 21 }, 2.5);
  }
  return { height: 22 + level * 3, smoke: [], sparkle: [] };
}

/** Prédio comercial (bancos, energia, indústria, tecnologia...): cresce em andares. */
function drawOffice(
  pen: IsoPen,
  level: number,
  seed: number,
  style: string,
): ArtResult {
  const palette: Record<string, { wall: number; top: number; glass: number }> =
    {
      glass: { wall: 0x5f9fd1, top: 0x8cc0e6, glass: 0xd6ecfa },
      brick: { wall: 0xb8664d, top: 0x9c5643, glass: 0x8fd0f0 },
      stone: { wall: 0xcfc6b8, top: 0xb7ad9e, glass: 0x8fd0f0 },
    };
  const c = palette[style] ?? palette.glass!;
  const h = [18, 30, 46, 66, 90][Math.min(5, Math.max(1, level)) - 1]!;
  const floors = Math.max(2, Math.round(h / 9));
  pen.shadow(0.14, 0.14, 0.72, 0.72);
  pen.box(0.14, 0.14, 0, 0.72, 0.72, h, c.wall, { top: c.top });
  pen.windows(
    { u: 0.14, v: 0.14, z: 4, w: 0.72, d: 0.72, h: h - 4 },
    { floors, left: 3, right: 3, color: c.glass },
  );
  pen.onLeft(0x37474f, 0.86, 0.42, 0.58, 0, 8);
  // faixa colorida da "empresa" (varia por ativo)
  const accent = pick(AWNINGS, seed);
  pen.onLeft(accent, 0.86, 0.14, 0.86, h - 4, h - 1);
  pen.onRight(shade(accent, 0.8), 0.86, 0.14, 0.86, h - 4, h - 1);
  if (level >= 3) pen.box(0.3, 0.3, h, 0.25, 0.25, 6, C.steel);
  if (level >= 5) {
    const tip = pen.p(0.6, 0.6, h);
    pen.line(C.dark, tip, { x: tip.x, y: tip.y - 16 }, 1.5);
    pen.circle(0xff3b30, { x: tip.x, y: tip.y - 16 }, 2);
  }
  return { height: h + (level >= 5 ? 18 : 8), smoke: [], sparkle: [] };
}

/** Muda de aporte: arvorezinha recém-plantada com estaca (uma por mês com aporte). */
function drawSeedling(pen: IsoPen, seed: number): ArtResult {
  const b = pen.p(0.5, 0.5);
  pen.ellipse(C.soil, b, 16, 7);
  pen.line(C.woodTop, b, { x: b.x + 4, y: b.y - 14 }, 1.5);
  pen.line(C.stalk, b, { x: b.x, y: b.y - 10 }, 2);
  const leaf = seed % 2 === 0 ? 0x7cc456 : 0x9ccc65;
  pen.ellipse(leaf, { x: b.x - 3.5, y: b.y - 10 }, 7, 4);
  pen.ellipse(shade(leaf, 0.85), { x: b.x + 3.5, y: b.y - 12 }, 7, 4);
  if (seed % 3 === 0) pen.circle(0xff8fab, { x: b.x - 6, y: b.y - 2 }, 1.6);
  return { height: 16, smoke: [], sparkle: [] };
}

/** Posições de plantio em fileiras, já ordenadas do fundo para a frente. */
function plantGrid(u0: number, v0: number, w: number, d: number, step: number) {
  const spots: { u: number; v: number }[] = [];
  for (let u = u0 + step / 2; u < u0 + w; u += step) {
    for (let v = v0 + step / 2; v < v0 + d; v += step) spots.push({ u, v });
  }
  return spots.sort((a, b) => a.u + a.v - (b.u + b.v));
}

function soil(pen: IsoPen, u: number, v: number, w: number, d: number): void {
  const p = pen.p.bind(pen);
  pen.poly(C.soil, [p(u, v), p(u + w, v), p(u + w, v + d), p(u, v + d)]);
  for (let fv = v + 0.15; fv < v + d; fv += 0.3) {
    pen.line(C.soilDark, p(u + 0.04, fv), p(u + w - 0.04, fv), 2, 0.7);
  }
  pen.outline(
    shade(C.soil, 0.75),
    [p(u, v), p(u + w, v), p(u + w, v + d), p(u, v + d)],
    1.5,
    0.6,
  );
}

/** Pé de milho: caule, folhas compridas, espiga amarela e pendão no topo. */
function corn(pen: IsoPen, u: number, v: number, stage: number): void {
  const b = pen.p(u, v);
  const H = 8 + 20 * stage;
  const leafLen = 3 + 8 * stage;
  pen.line(C.stalk, b, { x: b.x, y: b.y - H }, 2);
  pen.tri(
    C.leaf,
    { x: b.x, y: b.y - H * 0.25 },
    { x: b.x - leafLen, y: b.y - H * 0.5 },
    { x: b.x - 1, y: b.y - H * 0.38 },
  );
  pen.tri(
    C.leafDark,
    { x: b.x, y: b.y - H * 0.4 },
    { x: b.x + leafLen, y: b.y - H * 0.66 },
    { x: b.x + 1, y: b.y - H * 0.52 },
  );
  pen.tri(
    C.leaf,
    { x: b.x, y: b.y - H * 0.6 },
    { x: b.x - leafLen * 0.8, y: b.y - H * 0.88 },
    { x: b.x, y: b.y - H * 0.72 },
  );
  if (stage >= 0.7) {
    const cob = { x: b.x + 2.5, y: b.y - H * 0.5 };
    pen.ellipse(C.cob, cob, 4.5, 9);
    pen.circle(0xfff1a8, { x: cob.x - 0.8, y: cob.y - 1.5 }, 1.1);
    pen.tri(
      C.leafDark,
      { x: cob.x - 2, y: cob.y + 4 },
      { x: cob.x + 2.5, y: cob.y + 4 },
      { x: cob.x + 2.5, y: cob.y - 3 },
    );
    for (const dx of [-3, 0, 3]) {
      pen.line(
        C.tassel,
        { x: b.x, y: b.y - H },
        { x: b.x + dx, y: b.y - H - 4 },
        1,
      );
    }
  }
}

function cabbage(pen: IsoPen, u: number, v: number): void {
  const b = pen.p(u, v);
  pen.ellipse(0x3f8f3a, { x: b.x, y: b.y - 3 }, 13, 9);
  pen.ellipse(0x7cc95a, { x: b.x, y: b.y - 4.5 }, 9, 6);
  pen.ellipse(0xb6e388, { x: b.x - 1, y: b.y - 5.5 }, 4, 3);
}

function carrot(pen: IsoPen, u: number, v: number): void {
  const b = pen.p(u, v);
  pen.ellipse(0xe67e22, { x: b.x, y: b.y - 1 }, 5, 3);
  for (const dx of [-3, 0, 3]) {
    pen.line(
      0x4e9a2b,
      { x: b.x, y: b.y - 1 },
      { x: b.x + dx, y: b.y - 8 },
      1.5,
    );
  }
}

function scarecrow(pen: IsoPen, u: number, v: number): void {
  const b = pen.p(u, v);
  pen.line(C.wood, b, { x: b.x, y: b.y - 30 }, 2);
  pen.line(C.wood, { x: b.x - 9, y: b.y - 22 }, { x: b.x + 9, y: b.y - 22 }, 2);
  pen.rect(0x3b6fb6, b.x - 5, b.y - 24, 10, 10);
  pen.circle(0xf2d29b, { x: b.x, y: b.y - 30 }, 4);
  pen.tri(
    0x8a5a2b,
    { x: b.x - 7, y: b.y - 32 },
    { x: b.x + 7, y: b.y - 32 },
    { x: b.x, y: b.y - 39 },
  );
}

function fencePosts(pen: IsoPen, pts: { u: number; v: number }[]): void {
  const p = pen.p.bind(pen);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    pen.box(a.u - 0.02, a.v - 0.02, 0, 0.04, 0.04, 8, C.woodTop, {
      edges: false,
    });
    const next = pts[i + 1];
    if (next) {
      pen.line(C.woodTop, p(a.u, a.v, 6), p(next.u, next.v, 6), 1.5);
      pen.line(C.wood, p(a.u, a.v, 3), p(next.u, next.v, 3), 1.5);
    }
  }
}

function edgePoints(
  from: { u: number; v: number },
  to: { u: number; v: number },
  n: number,
) {
  return Array.from({ length: n + 1 }, (_, i) => ({
    u: from.u + ((to.u - from.u) * i) / n,
    v: from.v + ((to.v - from.v) * i) / n,
  }));
}

function fenceBack(
  pen: IsoPen,
  u: number,
  v: number,
  w: number,
  d: number,
): void {
  fencePosts(pen, edgePoints({ u, v: v + d }, { u, v }, 6));
  fencePosts(pen, edgePoints({ u, v }, { u: u + w, v }, 6));
}

function fenceFront(
  pen: IsoPen,
  u: number,
  v: number,
  w: number,
  d: number,
): void {
  fencePosts(pen, edgePoints({ u, v: v + d }, { u: u + w, v: v + d }, 6));
  fencePosts(pen, edgePoints({ u: u + w, v }, { u: u + w, v: v + d }, 6));
}

function barn(pen: IsoPen, u: number, v: number, w: number, d: number): void {
  const p = pen.p.bind(pen);
  const bu = u + 0.08;
  const bv = v + 0.08;
  const bw = w - 0.16;
  const bd = d - 0.16;
  const h = 20;
  const fv = bv + bd;
  pen.shadow(bu, bv, bw, bd);
  pen.box(bu, bv, 0, bw, bd, h, C.barnRed);
  pen.onLeft(0x7d2620, fv, bu + 0.28, bu + bw - 0.28, 0, 14);
  const a = p(bu + 0.28, fv, 0);
  const b = p(bu + bw - 0.28, fv, 0);
  const c = p(bu + bw - 0.28, fv, 14);
  const e = p(bu + 0.28, fv, 14);
  pen.outline(C.white, [a, b, c, e], 1.5);
  pen.line(C.white, a, c, 1.5);
  pen.line(C.white, b, e, 1.5);
  pen.onRight(0x7d2620, bu + bw, bv + 0.3, bv + bd - 0.3, 8, 14);
  pen.gableRoof(bu, bv, h, bw, bd, 14, C.barnRoof, C.barnRed, "v");
  pen.onLeft(C.white, fv, bu + bw / 2 - 0.08, bu + bw / 2 + 0.08, h + 2, h + 7);
}

// ======================= COMÉRCIO (Comerciante: varejo) =======================

function drawShop(pen: IsoPen, level: number, seed: number): ArtResult {
  const p = pen.p.bind(pen);
  const awning = pick(AWNINGS, seed);
  const wall = pick(WALLS, seed >>> 3);

  if (level === 1) {
    pen.shadow(0.3, 0.35, 1.4, 0.55);
    pen.box(0.32, 0.38, 0, 0.05, 0.05, 27, C.wood, { edges: false });
    pen.box(1.63, 0.38, 0, 0.05, 0.05, 27, C.wood, { edges: false });
    pen.box(0.32, 0.5, 0, 1.36, 0.35, 9, C.wood, { top: C.woodTop });
    const fruits = [0xe53935, 0xff9800, 0xfdd835, 0x7cb342];
    for (let i = 0; i < 12; i++) {
      const u = 0.42 + i * 0.105;
      pen.circle(pick(fruits, Math.floor(i / 3)), p(u, 0.6, 11), 2.6);
      pen.circle(pick(fruits, Math.floor(i / 3) + 1), p(u, 0.75, 11), 2.6);
    }
    pen.box(0.32, 0.82, 0, 0.05, 0.05, 22, C.wood, { edges: false });
    pen.box(1.63, 0.82, 0, 0.05, 0.05, 22, C.wood, { edges: false });
    stripedAwning(pen, 0.26, 1.74, 0.34, 0.97, 29, 21, awning, 8);
    pen.box(1.74, 0.6, 0, 0.2, 0.22, 7, C.wood);
    pen.circle(0xe53935, p(1.82, 0.7, 9), 2.4);
    pen.circle(0xe53935, p(1.88, 0.76, 9), 2.4);
    return { height: 32, smoke: [], sparkle: [] };
  }

  if (level <= 3) {
    const h = level === 2 ? 24 : 30;
    pen.shadow(0.15, 0.12, 1.7, 0.74);
    pen.box(0.15, 0.12, 0, 1.7, 0.72, h, level === 3 ? 0xe8eef5 : wall);
    const f = 0.84;
    const glassTo = level === 3 ? 1.15 : 1.0;
    pen.onLeft(C.glass, f, 0.25, glassTo, 3, level === 3 ? 19 : 15);
    for (let u = 0.45; u < glassTo; u += 0.2) {
      pen.line(C.white, p(u, f, 3), p(u, f, level === 3 ? 19 : 15), 1.5, 0.8);
    }
    pen.onLeft(C.door, f, 1.3, 1.55, 0, 15);
    pen.onRight(C.glass, 1.85, 0.3, 0.66, 6, 15);
    stripedAwning(pen, 0.2, glassTo + 0.05, f, 1.0, h - 5, h - 10, awning, 6);
    // placa no telhado
    const sign = level === 3 ? 0xf1c40f : awning;
    pen.box(0.45, 0.7, h, 1.1, 0.06, level === 3 ? 11 : 9, sign);
    for (let i = 0; i < 6; i++) {
      const u = 0.6 + i * 0.15;
      pen.onLeft(C.white, 0.76, u, u + 0.08, h + 3, h + (level === 3 ? 8 : 6));
    }
    if (level === 3) {
      pen.box(1.4, 0.25, h, 0.25, 0.2, 6, C.steel);
      bush(pen, 0.1, 0.95);
      bush(pen, 1.92, 0.92);
    }
    return { height: h + 14, smoke: [], sparkle: [] };
  }

  if (level === 4) {
    const h = 46;
    pen.shadow(0.15, 0.12, 1.7, 0.74);
    pen.box(0.15, 0.12, 0, 1.7, 0.72, h, wall);
    pen.onLeft(C.glass, 0.84, 0.25, 1.15, 3, 18);
    pen.onLeft(C.door, 0.84, 1.3, 1.55, 0, 15);
    pen.windows(
      { u: 0.15, v: 0.12, z: 22, w: 1.7, d: 0.72, h: 24 },
      { floors: 1, left: 5, right: 2, color: C.glass },
    );
    stripedAwning(pen, 0.2, 1.2, 0.84, 1.0, 20, 15, awning, 6);
    pen.box(0.3, 0.84, 24, 1.4, 0.04, 6, 0xf1c40f);
    pen.box(0.1, 0.08, h, 1.8, 0.8, 3, shade(wall, 0.9));
    return { height: h + 6, smoke: [], sparkle: [] };
  }

  // Rede de lojas: dois prédios lado a lado, cada um com vitrine e letreiro
  const second = pick(AWNINGS, seed + 1);
  for (const [u0, h, color, aw] of [
    [0.1, 40, wall, awning],
    [1.02, 54, 0xe8eef5, second],
  ] as const) {
    pen.shadow(u0, 0.1, 0.88, 0.78);
    pen.box(u0, 0.1, 0, 0.88, 0.76, h, color);
    pen.onLeft(C.glass, 0.86, u0 + 0.08, u0 + 0.8, 3, 18);
    pen.windows(
      { u: u0, v: 0.1, z: 22, w: 0.88, d: 0.76, h: h - 22 },
      { floors: h > 45 ? 2 : 1, left: 3, right: 2, color: C.glass },
    );
    stripedAwning(pen, u0 + 0.05, u0 + 0.83, 0.86, 1.0, 20, 15, aw, 5);
    pen.box(u0 + 0.12, 0.6, h, 0.64, 0.05, 9, aw);
    const pole = p(u0 + 0.75, 0.3, h);
    pen.line(C.dark, pole, { x: pole.x, y: pole.y - 16 }, 1.5);
    pen.poly(aw, [
      { x: pole.x, y: pole.y - 16 },
      { x: pole.x + 10, y: pole.y - 13 },
      { x: pole.x, y: pole.y - 10 },
    ]);
  }
  return { height: 72, smoke: [], sparkle: [] };
}

/** Toldo listrado inclinado, do fundo (mais alto) para a frente (mais baixo), com franja. */
function stripedAwning(
  pen: IsoPen,
  u0: number,
  u1: number,
  vBack: number,
  vFront: number,
  zBack: number,
  zFront: number,
  color: number,
  stripes: number,
): void {
  const p = pen.p.bind(pen);
  const step = (u1 - u0) / stripes;
  for (let i = 0; i < stripes; i++) {
    const a = u0 + i * step;
    const b = a + step;
    pen.poly(i % 2 === 0 ? color : C.white, [
      p(a, vBack, zBack),
      p(b, vBack, zBack),
      p(b, vFront, zFront),
      p(a, vFront, zFront),
    ]);
    pen.tri(
      i % 2 === 0 ? color : C.white,
      p(a, vFront, zFront),
      p(b, vFront, zFront),
      p(a + step / 2, vFront, zFront - 3),
    );
  }
  pen.line(
    shade(color, 0.7),
    p(u0, vFront, zFront),
    p(u1, vFront, zFront),
    1,
    0.6,
  );
}

// ======================= ENFEITES =======================

function bush(pen: IsoPen, u: number, v: number): void {
  const b = pen.p(u, v);
  pen.ellipse(0x1b3a1f, { x: b.x + 2, y: b.y }, 14, 6, 0.15);
  pen.circle(0x3e8e41, { x: b.x - 3, y: b.y - 4 }, 4.5);
  pen.circle(0x4caf50, { x: b.x + 3, y: b.y - 4 }, 4.5);
  pen.circle(0x66bb6a, { x: b.x, y: b.y - 7 }, 4.5);
}

function flowerBed(pen: IsoPen, u: number, v: number, seed: number): void {
  const colors = [0xff6f91, 0xffc75f, 0xf9f871, 0xd65db1];
  const b = pen.p(u, v);
  for (let i = 0; i < 5; i++) {
    pen.circle(0x3e8e41, { x: b.x - 8 + i * 4, y: b.y - 1 + (i % 2) }, 2);
    pen.circle(
      pick(colors, seed + i),
      { x: b.x - 8 + i * 4, y: b.y - 3 + (i % 2) },
      1.6,
    );
  }
}

function drawTree(pen: IsoPen, seed: number): ArtResult {
  const variant = seed % 3;
  const base = pen.p(0.5, 0.5);
  pen.ellipse(0x1b3a1f, { x: base.x + 5, y: base.y + 1 }, 30, 13, 0.16);
  pen.box(0.46, 0.46, 0, 0.08, 0.08, variant === 1 ? 8 : 13, C.trunk, {
    edges: false,
  });

  if (variant === 1) {
    // pinheiro: três "andares" de folhas
    for (let i = 0; i < 3; i++) {
      const y = base.y - 8 - i * 9;
      const half = 13 - i * 3;
      pen.tri(
        0x2e7d4f,
        { x: base.x - half, y },
        { x: base.x, y },
        { x: base.x, y: y - 16 },
      );
      pen.tri(
        0x23663f,
        { x: base.x, y },
        { x: base.x + half, y },
        { x: base.x, y: y - 16 },
      );
    }
    return { height: 44, smoke: [], sparkle: [] };
  }

  const blossom = variant === 2;
  const dark = blossom ? 0xd6729c : 0x3a8f3e;
  const mid = blossom ? 0xf29bbd : 0x4caf50;
  const light = blossom ? 0xffc6dc : 0x7bd389;
  const c = { x: base.x, y: base.y - 24 };
  pen.circle(dark, { x: c.x + 6, y: c.y + 4 }, 9);
  pen.circle(mid, { x: c.x - 6, y: c.y + 3 }, 9);
  pen.circle(mid, { x: c.x, y: c.y - 4 }, 11);
  pen.circle(light, { x: c.x - 4, y: c.y - 8 }, 5);
  if (blossom) {
    for (const [dx, dy] of [
      [-7, 2],
      [5, -6],
      [2, 6],
      [-2, -10],
    ] as const) {
      pen.circle(C.white, { x: c.x + dx, y: c.y + dy }, 1.4);
    }
  }
  return { height: 40, smoke: [], sparkle: [] };
}

function drawRoad(pen: IsoPen, links: RoadLinks | null): ArtResult {
  const p = pen.p.bind(pen);
  const l = links ?? {
    xMinus: false,
    xPlus: false,
    yMinus: false,
    yPlus: false,
  };
  pen.poly(C.asphalt, [p(0, 0), p(1, 0), p(1, 1), p(0, 1)]);
  const curb = 0.14;
  // calçada nos lados SEM rua vizinha
  if (!l.yMinus)
    pen.poly(C.sidewalk, [p(0, 0), p(1, 0), p(1, curb), p(0, curb)]);
  if (!l.xMinus)
    pen.poly(C.sidewalk, [p(0, 0), p(curb, 0), p(curb, 1), p(0, 1)]);
  if (!l.yPlus)
    pen.poly(shade(C.sidewalk, 0.92), [
      p(0, 1 - curb),
      p(1, 1 - curb),
      p(1, 1),
      p(0, 1),
    ]);
  if (!l.xPlus)
    pen.poly(shade(C.sidewalk, 0.85), [
      p(1 - curb, 0),
      p(1, 0),
      p(1, 1),
      p(1 - curb, 1),
    ]);
  // faixa amarela tracejada em direção a cada vizinho
  const center = { u: 0.5, v: 0.5 };
  const ends: { u: number; v: number }[] = [];
  if (l.xMinus) ends.push({ u: 0, v: 0.5 });
  if (l.xPlus) ends.push({ u: 1, v: 0.5 });
  if (l.yMinus) ends.push({ u: 0.5, v: 0 });
  if (l.yPlus) ends.push({ u: 0.5, v: 1 });
  for (const e of ends) {
    for (const [t0, t1] of [
      [0.1, 0.35],
      [0.6, 0.85],
    ] as const) {
      pen.line(
        C.stripe,
        p(center.u + (e.u - center.u) * t0, center.v + (e.v - center.v) * t0),
        p(center.u + (e.u - center.u) * t1, center.v + (e.v - center.v) * t1),
        2,
      );
    }
  }
  if (ends.length === 0) pen.ellipse(C.stripe, p(0.5, 0.5), 10, 5, 0.8);
  return { height: 3, smoke: [], sparkle: [] };
}

// ======================= BÔNUS DE DIVERSIFICAÇÃO =======================
// Aparecem sozinhos quando a cidade tem construções em vários setores
// (3 = praça, 5 = parque, 7 = estátua). São enfeites: nunca dão dinheiro.

function paving(pen: IsoPen, w: number, d: number): void {
  const p = pen.p.bind(pen);
  pen.poly(0xd9d2c3, [p(0, 0), p(w, 0), p(w, d), p(0, d)]);
  for (let i = 1; i < w * 4; i++)
    pen.line(0xc4bba8, p(i / 4, 0), p(i / 4, d), 1, 0.6);
  for (let j = 1; j < d * 4; j++)
    pen.line(0xc4bba8, p(0, j / 4), p(w, j / 4), 1, 0.6);
  pen.outline(0xa89f8c, [p(0, 0), p(w, 0), p(w, d), p(0, d)], 2, 0.8);
}

function bench(pen: IsoPen, u: number, v: number, alongU: boolean): void {
  const [w, d] = alongU ? [0.42, 0.12] : [0.12, 0.42];
  pen.box(u, v, 3, w, d, 2, C.wood, { top: C.woodTop, edges: false });
  if (alongU) pen.box(u, v, 5, w, 0.04, 5, C.wood, { edges: false });
  else pen.box(u, v, 5, 0.04, d, 5, C.wood, { edges: false });
}

function lamp(pen: IsoPen, u: number, v: number): Point {
  const b = pen.p(u, v);
  pen.rect(0x37474f, b.x - 1, b.y - 26, 2, 26);
  pen.circle(0xfff3c4, { x: b.x, y: b.y - 28 }, 3.5);
  pen.circle(0xffffff, { x: b.x - 1, y: b.y - 29 }, 1.2, 0.8);
  return { x: b.x, y: b.y - 28 };
}

function drawPlaza(pen: IsoPen): ArtResult {
  paving(pen, 2, 2);
  for (const [u, v] of [
    [0.25, 0.25],
    [1.75, 0.25],
    [0.25, 1.75],
    [1.75, 1.75],
  ] as const) {
    const b = pen.p(u, v);
    pen.ellipse(0x6d4c41, b, 22, 11);
    flowerBed(pen, u, v + 0.05, Math.round(u * 7 + v * 3));
  }
  bench(pen, 0.8, 0.12, true);
  bench(pen, 0.12, 0.8, false);
  // chafariz de dois andares
  const c = pen.p(1, 1);
  pen.ellipse(0x1b3a1f, { x: c.x + 3, y: c.y + 2 }, 64, 28, 0.15);
  pen.cylinder(1, 1, 0, 28, 7, 0xbdb5a6);
  pen.ellipse(0x5cc1e6, { x: c.x, y: c.y - 7 }, 50, 22);
  pen.ellipse(0x9be3f7, { x: c.x - 8, y: c.y - 9 }, 18, 6, 0.7);
  pen.cylinder(1, 1, 7, 4, 14, 0xcfc8ba);
  pen.cylinder(1, 1, 21, 12, 4, 0xbdb5a6);
  pen.ellipse(0x5cc1e6, { x: c.x, y: c.y - 25 }, 20, 9);
  // jatos d'água
  for (const dx of [-7, 0, 7]) {
    pen.line(
      0xd6f4ff,
      { x: c.x, y: c.y - 34 },
      { x: c.x + dx * 2, y: c.y - 12 },
      1.5,
      0.8,
    );
  }
  pen.circle(0xe6f9ff, { x: c.x, y: c.y - 36 }, 3);
  const l1 = lamp(pen, 1.85, 1.0);
  const l2 = lamp(pen, 1.0, 1.85);
  return {
    height: 44,
    smoke: [],
    sparkle: [{ x: c.x, y: c.y - 36 }, { x: c.x - 10, y: c.y - 9 }, l1, l2],
  };
}

function drawPark(pen: IsoPen, seed: number): ArtResult {
  const p = pen.p.bind(pen);
  pen.poly(0x7ccf62, [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
  // caminhos em cruz
  pen.poly(PATH_SAND, [p(0.9, 0), p(1.1, 0), p(1.1, 2), p(0.9, 2)]);
  pen.poly(PATH_SAND, [p(0, 0.9), p(2, 0.9), p(2, 1.1), p(0, 1.1)]);
  pen.outline(0x5fa64a, [p(0, 0), p(2, 0), p(2, 2), p(0, 2)], 2, 0.7);
  // laguinho com patinho
  const lake = pen.p(1.5, 1.5);
  pen.ellipse(0x9a8a6e, lake, 42, 20);
  pen.ellipse(0x5cc1e6, lake, 36, 16);
  pen.ellipse(0xffffff, { x: lake.x + 4, y: lake.y - 2 }, 6, 3);
  pen.circle(0x2e7d32, { x: lake.x + 1, y: lake.y - 5 }, 2);
  // árvores nos cantos de trás
  for (const [u, v] of [
    [0.4, 0.4],
    [1.6, 0.4],
    [0.4, 1.6],
  ] as const) {
    const b = pen.p(u, v);
    pen.ellipse(0x1b3a1f, { x: b.x + 4, y: b.y + 1 }, 24, 10, 0.16);
    pen.rect(C.trunk, b.x - 2, b.y - 12, 4, 12);
    pen.circle(0x3a8f3e, { x: b.x + 4, y: b.y - 18 }, 8);
    pen.circle(0x4caf50, { x: b.x - 4, y: b.y - 19 }, 8);
    pen.circle(0x7bd389, { x: b.x - 1, y: b.y - 25 }, 6);
  }
  // coreto no cruzamento
  const g = pen.p(1, 1);
  pen.cylinder(1, 1, 0, 14, 4, 0xf3efe4);
  for (const dx of [-11, -4, 4, 11])
    pen.rect(0xffffff, g.x + dx - 1, g.y - 20, 2, 16);
  pen.tri(
    0xd9534f,
    { x: g.x - 17, y: g.y - 19 },
    { x: g.x, y: g.y - 36 },
    { x: g.x, y: g.y - 15 },
  );
  pen.tri(
    0xb8433f,
    { x: g.x, y: g.y - 15 },
    { x: g.x, y: g.y - 36 },
    { x: g.x + 17, y: g.y - 19 },
  );
  pen.circle(C.gold, { x: g.x, y: g.y - 37 }, 2);
  bench(pen, 0.15, 1.3, false);
  flowerBed(pen, 1.7, 0.95, seed);
  return { height: 42, smoke: [], sparkle: [{ x: g.x, y: g.y - 37 }] };
}

/** Estátua da Cora (a coruja mentora) em dourado, num pedestal. */
function drawStatue(pen: IsoPen): ArtResult {
  pen.shadow(0.15, 0.15, 0.7, 0.7);
  pen.box(0.15, 0.15, 0, 0.7, 0.7, 4, C.stone, { top: C.stoneLight });
  pen.box(0.3, 0.3, 4, 0.4, 0.4, 14, C.marble);
  const b = pen.p(0.5, 0.5, 18);
  const gold = C.gold;
  const dark = shade(gold, 0.75);
  pen.ellipse(dark, { x: b.x, y: b.y - 2 }, 16, 6);
  pen.ellipse(gold, { x: b.x, y: b.y - 11 }, 15, 18);
  pen.ellipse(shade(gold, 1.15), { x: b.x - 2, y: b.y - 9 }, 8, 10);
  pen.circle(gold, { x: b.x, y: b.y - 23 }, 7.5);
  pen.tri(
    dark,
    { x: b.x - 7, y: b.y - 27 },
    { x: b.x - 4, y: b.y - 34 },
    { x: b.x - 2, y: b.y - 28 },
  );
  pen.tri(
    dark,
    { x: b.x + 7, y: b.y - 27 },
    { x: b.x + 4, y: b.y - 34 },
    { x: b.x + 2, y: b.y - 28 },
  );
  pen.circle(0xfff8e1, { x: b.x - 3, y: b.y - 23 }, 2.6);
  pen.circle(0xfff8e1, { x: b.x + 3, y: b.y - 23 }, 2.6);
  pen.circle(dark, { x: b.x - 3, y: b.y - 23 }, 1.1);
  pen.circle(dark, { x: b.x + 3, y: b.y - 23 }, 1.1);
  pen.tri(
    shade(gold, 0.6),
    { x: b.x - 1.5, y: b.y - 20 },
    { x: b.x + 1.5, y: b.y - 20 },
    { x: b.x, y: b.y - 17 },
  );
  // plaquinha no pedestal
  pen.onLeft(shade(C.gold, 0.9), 0.7, 0.38, 0.62, 7, 12);
  return {
    height: 54,
    smoke: [],
    sparkle: [
      { x: b.x - 4, y: b.y - 26 },
      { x: b.x + 3, y: b.y - 12 },
    ],
  };
}
