import type { Career } from "@/config/careers";
import { t } from "@/lib/i18n";

import { BuildingIcon } from "../city/BuildingIcon";

const RISK_STYLE = {
  low: "bg-emerald-100 text-emerald-800",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-rose-100 text-rose-800",
} as const;

/** Cartão de carreira: o que constrói, investimentos ligados, risco e metáforas. */
export function CareerCard({
  career,
  selected,
  onSelect,
}: {
  career: Career;
  selected: boolean;
  onSelect: () => void;
}) {
  const disabled = !career.available;
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={`flex w-full flex-col gap-1.5 rounded-2xl border-2 p-3 text-left transition ${
        selected
          ? "border-emerald-500 bg-emerald-50 shadow-md"
          : "border-gray-200 bg-white hover:border-emerald-300"
      } disabled:cursor-not-allowed disabled:opacity-55`}
    >
      <div className="flex items-center gap-2">
        {career.buildings[0] ? (
          <BuildingIcon slug={career.buildings[0]} />
        ) : (
          <span className="flex size-9 items-center justify-center rounded-xl bg-gray-100 text-lg">
            ?
          </span>
        )}
        <span className="flex-1 text-base font-extrabold">
          {t(career.nameKey)}
        </span>
        {disabled ? (
          <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-bold text-gray-600">
            {t("career.comingSoon")}
          </span>
        ) : (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${RISK_STYLE[career.risk]}`}
          >
            {t(`career.risk.${career.risk}`)}
          </span>
        )}
      </div>
      <p className="text-sm text-gray-700">{t(career.descriptionKey)}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs text-gray-600">
        <dt className="font-bold">{t("career.label.chain")}</dt>
        <dd>{t(career.chainKey)}</dd>
        <dt className="font-bold">{t("career.label.categories")}</dt>
        <dd>{t(career.categoriesKey)}</dd>
        <dt className="font-bold">{t("career.label.yield")}</dt>
        <dd>{t(career.yieldKey)}</dd>
        <dt className="font-bold">{t("career.label.drop")}</dt>
        <dd>{t(career.dropKey)}</dd>
      </dl>
    </button>
  );
}
