import type { Footprint } from "@/lib/city/types";
import type { MessageKey } from "@/locales/pt-BR";

// Catálogo de construções. Na Fase 2 ele passa a ser organizado por carreira
// (config/careers.ts), com as categorias de investimento ligadas a cada uma.
// A arte de cada tipo e nível fica em game/art/buildings.ts.

export type BuildingKind =
  /** Cresce de nível conforme o investimento (hoje: modo teste). */
  | "investment"
  /** Enfeite da cidade: sem nível e sem valor. */
  | "decor";

export interface BuildingType {
  slug: string;
  nameKey: MessageKey;
  careerKey: MessageKey;
  kind: BuildingKind;
  footprint: Footprint;
  /** true = gerada pelo jogo (ex.: mudas de aporte); não aparece na paleta. */
  virtual?: boolean;
  /** Nome de cada nível (1 a 5), só para construções de investimento. */
  levelNameKeys?: readonly [
    MessageKey,
    MessageKey,
    MessageKey,
    MessageKey,
    MessageKey,
  ];
}

export const BUILDING_TYPES: readonly BuildingType[] = [
  {
    slug: "vault",
    nameKey: "building.vault",
    careerKey: "career.saver",
    kind: "investment",
    footprint: { w: 1, h: 1 },
    levelNameKeys: [
      "level.vault.1",
      "level.vault.2",
      "level.vault.3",
      "level.vault.4",
      "level.vault.5",
    ],
  },
  {
    slug: "garden",
    nameKey: "building.garden",
    careerKey: "career.farmer",
    kind: "investment",
    footprint: { w: 2, h: 2 },
    levelNameKeys: [
      "level.garden.1",
      "level.garden.2",
      "level.garden.3",
      "level.garden.4",
      "level.garden.5",
    ],
  },
  {
    slug: "house",
    nameKey: "building.house",
    careerKey: "career.builder",
    kind: "investment",
    footprint: { w: 1, h: 1 },
    levelNameKeys: [
      "level.house.1",
      "level.house.2",
      "level.house.3",
      "level.house.4",
      "level.house.5",
    ],
  },
  {
    slug: "stall",
    nameKey: "building.stall",
    careerKey: "career.merchant",
    kind: "investment",
    footprint: { w: 2, h: 1 },
    levelNameKeys: [
      "level.stall.1",
      "level.stall.2",
      "level.stall.3",
      "level.stall.4",
      "level.stall.5",
    ],
  },
  {
    slug: "grove",
    nameKey: "building.grove",
    careerKey: "career.tech",
    kind: "investment",
    footprint: { w: 2, h: 2 },
    levelNameKeys: [
      "level.grove.1",
      "level.grove.2",
      "level.grove.3",
      "level.grove.4",
      "level.grove.5",
    ],
  },
  {
    slug: "office",
    nameKey: "building.office",
    careerKey: "career.industrial",
    kind: "investment",
    footprint: { w: 1, h: 1 },
    levelNameKeys: [
      "level.office.1",
      "level.office.2",
      "level.office.3",
      "level.office.4",
      "level.office.5",
    ],
  },
  {
    slug: "seedling",
    nameKey: "building.seedling",
    careerKey: "career.decor",
    kind: "decor",
    virtual: true,
    footprint: { w: 1, h: 1 },
  },
  ...(
    [
      ["plaza", 2],
      ["park", 2],
      ["statue", 1],
    ] as const
  ).map(([slug, size]): BuildingType => ({
    slug,
    nameKey: `building.${slug}`,
    careerKey: "career.bonus",
    kind: "decor",
    virtual: true,
    footprint: { w: size, h: size },
  })),
  {
    slug: "tree",
    nameKey: "building.tree",
    careerKey: "career.decor",
    kind: "decor",
    footprint: { w: 1, h: 1 },
  },
  {
    slug: "road",
    nameKey: "building.road",
    careerKey: "career.decor",
    kind: "decor",
    footprint: { w: 1, h: 1 },
  },
];

const BY_SLUG = new Map(BUILDING_TYPES.map((t) => [t.slug, t]));

/** Tipo desconhecido (ex.: removido do catálogo) vira um enfeite 1×1, em vez de quebrar a cidade. */
const UNKNOWN_TYPE: BuildingType = {
  slug: "unknown",
  nameKey: "building.unknown",
  careerKey: "career.decor",
  kind: "decor",
  footprint: { w: 1, h: 1 },
};

export function getBuildingType(slug: string): BuildingType {
  return BY_SLUG.get(slug) ?? UNKNOWN_TYPE;
}

export function footprintOf(slug: string): Footprint {
  return getBuildingType(slug).footprint;
}

export function isInvestment(slug: string): boolean {
  return getBuildingType(slug).kind === "investment";
}

export function isRoad(slug: string): boolean {
  return slug === "road";
}

/** Nome do nível atual (ex.: "Sobrado"), ou null para enfeites. */
export function levelNameKey(slug: string, level: number): MessageKey | null {
  const keys = getBuildingType(slug).levelNameKeys;
  return keys?.[Math.min(5, Math.max(1, level)) - 1] ?? null;
}

/** Tamanho do mapa (células por lado). */
export const CITY_SIZE = 20;
