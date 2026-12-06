"use client";

import { useState } from "react";

import { formatBRL } from "@/lib/format";
import { t } from "@/lib/i18n";
import { readSpreadsheet } from "@/lib/import/sheets";
import {
  parseStatement,
  type ImportedFixed,
  type ImportedMarket,
  type StatementResult,
} from "@/lib/import/statement";
import type { AssetSearchResult } from "@/lib/portfolio/types";

import { BuildingIcon } from "../city/BuildingIcon";
import { OpenFinanceButton } from "./OpenFinanceButton";

// Importação de extrato de posição (B3 / corretora). O arquivo é lido AQUI,
// no navegador: ele nunca é enviado a servidor. Só os itens que o jogador
// confirmar viram posições na carteira.

export interface ImportPlan {
  market: (ImportedMarket & { asset: AssetSearchResult })[];
  fixed: ImportedFixed[];
}

const CARD = "flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm";
const BTN =
  "rounded-xl px-4 py-2 text-sm font-bold shadow-sm active:translate-y-px disabled:opacity-40";

export function ImportStatement({
  busy,
  lookup,
  describe,
  onImport,
}: {
  busy: boolean;
  lookup: (tickers: string[]) => Promise<Map<string, AssetSearchResult>>;
  describe: (asset: AssetSearchResult) => string;
  onImport: (plan: ImportPlan) => Promise<void>;
}) {
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [unknown, setUnknown] = useState<string[]>([]);
  const [ignored, setIgnored] = useState(0);
  const [skip, setSkip] = useState<Set<string>>(new Set());

  /** Mostra a prévia de um extrato ou do Open Finance para o jogador confirmar. */
  async function preview(result: StatementResult) {
    const assets = await lookup(result.market.map((m) => m.ticker));
    const market = result.market.flatMap((m) => {
      const asset = assets.get(m.ticker);
      return asset ? [{ ...m, asset }] : [];
    });
    setUnknown(
      result.market.filter((m) => !assets.has(m.ticker)).map((m) => m.ticker),
    );
    setIgnored(result.ignoredRows);
    setSkip(new Set());
    if (market.length === 0 && result.fixed.length === 0)
      setError(t("import.nothing"));
    else setPlan({ market, fixed: result.fixed });
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setReading(true);
    setError(null);
    setPlan(null);
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error("too large");
      await preview(parseStatement(await readSpreadsheet(file)));
    } catch (e) {
      console.error("import:", e);
      setError(t("import.unreadable"));
    } finally {
      setReading(false);
    }
  }

  const toggle = (key: string) =>
    setSkip((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const chosen: ImportPlan | null = plan && {
    market: plan.market.filter((m) => !skip.has(`m:${m.ticker}`)),
    fixed: plan.fixed.filter((f) => !skip.has(`f:${f.label}`)),
  };
  const count = chosen ? chosen.market.length + chosen.fixed.length : 0;

  return (
    <section className={CARD} data-testid="import-statement">
      <h2 className="font-bold">{t("import.title")}</h2>
      <p className="text-xs text-gray-600">{t("import.hint")}</p>
      <label className={`${BTN} cursor-pointer self-start bg-sky-100`}>
        {reading ? t("import.reading") : t("import.choose")}
        <input
          type="file"
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          className="sr-only"
          aria-label={t("import.choose")}
          disabled={reading || busy}
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      <OpenFinanceButton
        disabled={reading || busy}
        onStart={() => {
          setError(null);
          setPlan(null);
        }}
        onResult={(result) => void preview(result)}
        onError={(message) => setError(message)}
      />
      {error && (
        <p className="rounded-xl bg-red-50 p-2 text-sm text-red-700">{error}</p>
      )}

      {plan && chosen && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{t("import.preview")}</p>
          <ul className="flex flex-col gap-1" data-testid="import-preview">
            {plan.market.map((m) => (
              <li key={m.ticker}>
                <label className="flex items-center gap-2 rounded-xl border border-gray-100 p-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-emerald-600"
                    checked={!skip.has(`m:${m.ticker}`)}
                    onChange={() => toggle(`m:${m.ticker}`)}
                  />
                  <BuildingIcon slug={m.asset.mirror.buildingType} />
                  <span className="flex flex-1 flex-col">
                    <span className="font-bold">
                      {m.ticker} ·{" "}
                      {t("import.quantity", {
                        quantity: String(m.quantity).replace(".", ","),
                      })}
                    </span>
                    <span className="text-xs text-gray-500">
                      {describe(m.asset)}
                    </span>
                  </span>
                  {m.price !== null && (
                    <span className="text-xs">{formatBRL(m.price)}</span>
                  )}
                </label>
              </li>
            ))}
            {plan.fixed.map((f) => (
              <li key={f.label}>
                <label className="flex items-center gap-2 rounded-xl border border-gray-100 p-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-emerald-600"
                    checked={!skip.has(`f:${f.label}`)}
                    onChange={() => toggle(`f:${f.label}`)}
                  />
                  <BuildingIcon slug="vault" />
                  <span className="flex-1 font-bold">{f.label}</span>
                  <span className="text-xs">{formatBRL(f.value)}</span>
                </label>
              </li>
            ))}
          </ul>
          {unknown.length > 0 && (
            <p className="text-xs text-amber-800">
              {t("import.unknown", { tickers: unknown.join(", ") })}
            </p>
          )}
          {ignored > 0 && (
            <p className="text-xs text-gray-500">
              {t("import.ignored", { count: ignored })}
            </p>
          )}
          <p className="text-xs text-gray-500">{t("import.rule")}</p>
          <button
            type="button"
            className={`${BTN} bg-emerald-600 text-white`}
            disabled={busy || count === 0}
            onClick={() =>
              void onImport(chosen).then(() => {
                setPlan(null);
              })
            }
          >
            {t("import.confirm", { count })}
          </button>
        </div>
      )}
    </section>
  );
}
