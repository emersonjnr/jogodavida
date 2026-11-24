import { t } from "@/lib/i18n";
import type { MessageKey } from "@/locales/pt-BR";
import { getBuildingType } from "@/config/buildings";

import { BuildingIcon } from "../city/BuildingIcon";

/** Os tipos de investimento e a construção que cada um vira (mesma regra do jogo). */
export const MAP_SLUGS = [
  "vault",
  "house",
  "garden",
  "grove",
  "stall",
  "office",
] as const;

/** Lista "construção → tipo de investimento" (usada na demonstração e na página inicial). */
export function MapList({ className = "" }: { className?: string }) {
  return (
    <ul className={`grid gap-2 sm:grid-cols-2 ${className}`}>
      {MAP_SLUGS.map((slug) => (
        <li key={slug} className="flex items-center gap-2">
          <BuildingIcon slug={slug} />
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-extrabold">
              {t(getBuildingType(slug).nameKey)}
            </span>
            <span className="text-xs text-gray-600">
              {t(`home.map.${slug}` as MessageKey)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MapLegend({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="rounded-3xl border-2 border-white/80 bg-white/95 p-3 text-gray-800 shadow-2xl"
      data-testid="demo-legend-panel"
    >
      <MapList />
      <button
        type="button"
        onClick={onClose}
        className="mt-2 w-full rounded-xl bg-gray-100 py-1.5 text-xs font-bold"
      >
        {t("demo.legend.close")}
      </button>
    </div>
  );
}
