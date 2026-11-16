import type { BonusSlug } from "@/config/progression";
import type { FootprintOf } from "@/lib/city/placement";
import type { CityLayout, PlacedBuilding } from "@/lib/city/types";
import { findFreeSpot } from "@/lib/portfolio/valuation";

/**
 * Coloca os bônus de diversificação (praça, parque, estátua) no primeiro lugar
 * livre perto do centro, sem cobrir construções nem as mudas. Não são salvos:
 * são recalculados sempre (se o jogador construir em cima, eles mudam de lugar).
 */
export function bonusExtras(
  bonuses: readonly BonusSlug[],
  layout: CityLayout,
  others: readonly PlacedBuilding[],
  footprintOf: FootprintOf,
): PlacedBuilding[] {
  const placed: PlacedBuilding[] = [];
  for (const slug of bonuses) {
    const spot = findFreeSpot(
      { ...layout, buildings: [...layout.buildings, ...others, ...placed] },
      footprintOf,
      slug,
    );
    if (spot)
      placed.push({ id: `bonus-${slug}`, type: slug, level: 1, ...spot });
  }
  return placed;
}
