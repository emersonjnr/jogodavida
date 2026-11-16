import type { Footprint } from "@/lib/city/types";
import type { MessageKey } from "@/locales/pt-BR";

// Catálogo PROVISÓRIO da Fase 1, só para testar a cidade.
// Na Fase 2 ele passa a ser organizado por carreira (config/careers.ts),
// com as categorias de investimento ligadas a cada construção.

export interface BuildingType {
  slug: string;
  nameKey: MessageKey;
  footprint: Footprint;
  /** Cor principal (hexadecimal 0xRRGGBB). Arte placeholder geométrica, sem assets de terceiros. */
  color: number;
  /** Altura, em pixels, no nível 1. */
  baseHeight: number;
}

export const BUILDING_TYPES: readonly BuildingType[] = [
  {
    slug: "vault",
    nameKey: "building.vault",
    footprint: { w: 1, h: 1 },
    color: 0xf2c14e,
    baseHeight: 18,
  },
  {
    slug: "garden",
    nameKey: "building.garden",
    footprint: { w: 2, h: 2 },
    color: 0x7cc35a,
    baseHeight: 6,
  },
  {
    slug: "house",
    nameKey: "building.house",
    footprint: { w: 1, h: 1 },
    color: 0xe76f51,
    baseHeight: 24,
  },
  {
    slug: "stall",
    nameKey: "building.stall",
    footprint: { w: 2, h: 1 },
    color: 0x4ea8de,
    baseHeight: 16,
  },
];

const BY_SLUG = new Map(BUILDING_TYPES.map((t) => [t.slug, t]));

/** Tipo desconhecido (ex.: removido do catálogo) vira uma caixa cinza 1×1, em vez de quebrar a cidade. */
const UNKNOWN_TYPE: BuildingType = {
  slug: "unknown",
  nameKey: "building.unknown",
  footprint: { w: 1, h: 1 },
  color: 0x9ca3af,
  baseHeight: 12,
};

export function getBuildingType(slug: string): BuildingType {
  return BY_SLUG.get(slug) ?? UNKNOWN_TYPE;
}

export function footprintOf(slug: string): Footprint {
  return getBuildingType(slug).footprint;
}

/** Tamanho do mapa (células por lado). */
export const CITY_SIZE = 20;
