import { clampLevel } from "./levels";
import { canPlace, type FootprintOf, type PlacementResult } from "./placement";
import type { CityLayout, PlacedBuilding } from "./types";

// Ações sobre a cidade como funções puras: recebem o estado atual e devolvem
// um estado NOVO (sem alterar o antigo). Isso facilita testar e salvar.

export type ActionResult =
  | { ok: true; layout: CityLayout; changed: PlacedBuilding | null }
  | {
      ok: false;
      reason: Exclude<PlacementResult, { ok: true }>["reason"] | "not_found";
    };

export function addBuilding(
  layout: CityLayout,
  footprintOf: FootprintOf,
  building: PlacedBuilding,
): ActionResult {
  const check = canPlace(
    layout,
    footprintOf,
    building.type,
    building.x,
    building.y,
  );
  if (!check.ok) return check;
  const added = { ...building, level: clampLevel(building.level) };
  return {
    ok: true,
    layout: { ...layout, buildings: [...layout.buildings, added] },
    changed: added,
  };
}

export function moveBuilding(
  layout: CityLayout,
  footprintOf: FootprintOf,
  id: string,
  x: number,
  y: number,
): ActionResult {
  const current = layout.buildings.find((b) => b.id === id);
  if (!current) return { ok: false, reason: "not_found" };
  const check = canPlace(layout, footprintOf, current.type, x, y, id);
  if (!check.ok) return check;
  return replace(layout, { ...current, x, y });
}

export function setLevel(
  layout: CityLayout,
  id: string,
  level: number,
): ActionResult {
  const current = layout.buildings.find((b) => b.id === id);
  if (!current) return { ok: false, reason: "not_found" };
  return replace(layout, { ...current, level: clampLevel(level) });
}

export function removeBuilding(layout: CityLayout, id: string): ActionResult {
  if (!layout.buildings.some((b) => b.id === id)) {
    return { ok: false, reason: "not_found" };
  }
  return {
    ok: true,
    layout: {
      ...layout,
      buildings: layout.buildings.filter((b) => b.id !== id),
    },
    changed: null,
  };
}

function replace(layout: CityLayout, updated: PlacedBuilding): ActionResult {
  return {
    ok: true,
    layout: {
      ...layout,
      buildings: layout.buildings.map((b) =>
        b.id === updated.id ? updated : b,
      ),
    },
    changed: updated,
  };
}
