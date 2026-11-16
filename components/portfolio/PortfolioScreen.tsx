"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { footprintOf, getBuildingType } from "@/config/buildings";
import { getCareer } from "@/config/careers";
import { MAX_GROWTH_LEVEL } from "@/config/growth";
import { CITY_SIZE } from "@/config/buildings";
import {
  levelForValue,
  progressToNextLevel,
  artStage,
} from "@/lib/growth/growth";
import { formatBRL, formatPct } from "@/lib/format";
import { t } from "@/lib/i18n";
import { newId } from "@/lib/id";
import type { Mirror } from "@/lib/market-data/classify";
import { FIXED_INCOME_MIRROR } from "@/lib/market-data/classify";
import type {
  AssetSearchResult,
  DividendKind,
  PortfolioPosition,
} from "@/lib/portfolio/types";
import {
  dayChange,
  findFreeSpot,
  positionValue,
  summarize,
} from "@/lib/portfolio/valuation";
import type { MessageKey } from "@/locales/pt-BR";

import { BuildingIcon } from "../city/BuildingIcon";
import { ImportStatement, type ImportPlan } from "./ImportStatement";
import { useGameSession, type ReadySession } from "../game/useGameSession";

// Carteira (Fase 3): o jogador declara o que investiu NA PRÓPRIA CORRETORA.
// O jogo nunca compra, vende nem movimenta dinheiro. A busca de ativos é
// neutra (ordem alfabética), sem destaques nem sugestões.

const CARD = "flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm";
const BTN =
  "rounded-xl px-4 py-2 text-sm font-bold shadow-sm active:translate-y-px disabled:opacity-40";
const INPUT =
  "min-w-0 rounded-xl border-2 border-gray-200 bg-white px-3 py-2 text-base";

function today(): string {
  return new Date().toLocaleDateString("en-CA");
}

const CROP_KEYS: Record<string, MessageKey> = {
  corn: "crop.corn",
  soy: "crop.soy",
  coffee: "crop.coffee",
  orange: "crop.orange",
};

/** "vira: Fazenda de café (Fazendeiro)" — o espelho do ativo na cidade. */
export function mirrorLabel(mirror: Mirror): string {
  const building = t(getBuildingType(mirror.buildingType).nameKey);
  const crop = CROP_KEYS[mirror.variety];
  const career = getCareer(mirror.career);
  const what = crop ? `${building} · ${t(crop)}` : building;
  return career ? `${what} (${t(career.nameKey)})` : what;
}

export function PortfolioScreen() {
  const { session, reload } = useGameSession();
  if (session.status === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        {t("city.loading")}
      </div>
    );
  }
  return <Portfolio session={session} reload={reload} />;
}

function Portfolio({
  session,
  reload,
}: {
  session: ReadySession;
  reload: () => Promise<void>;
}) {
  const { portfolio, positions } = session;
  const [message, setMessage] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const summary = summarize(positions);

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      await reload();
      setMessage({ text: success });
    } catch (e) {
      console.error("portfolio:", e);
      setMessage({ text: t("portfolio.error"), error: true });
    } finally {
      setBusy(false);
    }
  }

  /** Cria a construção ligada à posição, no primeiro lugar livre perto do centro. */
  async function placeBuilding(
    positionId: string,
    mirror: Mirror,
    value: number,
  ) {
    const buildings = await session.city.list();
    const spot = findFreeSpot(
      { size: CITY_SIZE, buildings },
      footprintOf,
      mirror.buildingType,
    );
    if (!spot) throw new Error("city full");
    await session.city.save({
      id: newId(),
      type: mirror.buildingType,
      x: spot.x,
      y: spot.y,
      level: artStage(levelForValue(value)),
      positionId,
    });
  }

  /**
   * Extrato importado: ativo que já existe tem a quantidade ATUALIZADA (o extrato
   * mostra a posição de hoje); ativo novo vira posição + construção. Sem mudas,
   * porque importar não é um aporte novo.
   */
  async function importPlan(plan: ImportPlan) {
    if (!portfolio) return;
    const byTicker = new Map(
      positions.filter((p) => p.ticker).map((p) => [p.ticker!, p]),
    );
    const byLabel = new Map(
      positions
        .filter((p) => p.kind === "fixed_income")
        .map((p) => [p.name, p]),
    );
    for (const m of plan.market) {
      const existing = byTicker.get(m.ticker);
      if (existing) {
        await portfolio.setQuantity(existing.id, m.quantity, m.price);
        continue;
      }
      const price = m.price ?? m.asset.close;
      if (!price) continue;
      const id = await portfolio.addMarket({
        ticker: m.ticker,
        quantity: m.quantity,
        price,
        date: today(),
        source: "statement",
      });
      await placeBuilding(
        id,
        m.asset.mirror,
        m.quantity * (m.asset.close ?? price),
      );
    }
    for (const f of plan.fixed) {
      const existing = byLabel.get(f.label);
      if (existing) {
        await portfolio.updateFixedValue(existing.id, f.value);
        continue;
      }
      const id = await portfolio.addFixedIncome({
        label: f.label,
        value: f.value,
        date: today(),
        source: "statement",
      });
      await placeBuilding(id, FIXED_INCOME_MIRROR, f.value);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">{t("portfolio.title")}</h1>
        <Link
          href="/cidade"
          className="text-sm font-bold text-emerald-700 underline"
        >
          {t("account.backToCity")}
        </Link>
      </header>
      <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
        {t("portfolio.notice")}
      </p>

      {!portfolio ? (
        <p className={CARD}>{t("portfolio.offline")}</p>
      ) : (
        <>
          <section className={CARD} data-testid="portfolio-summary">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-gray-500 uppercase">
                  {t("portfolio.total")}
                </div>
                <div className="text-2xl font-extrabold">
                  {formatBRL(summary.total)}
                </div>
              </div>
              <div className="text-right text-sm">
                <div className="text-gray-500">
                  {t("portfolio.invested", {
                    value: formatBRL(summary.invested),
                  })}
                </div>
                <div
                  className={
                    summary.dayChange >= 0 ? "text-green-700" : "text-red-600"
                  }
                >
                  {t("portfolio.dayChange", {
                    change: formatPct(summary.dayChange),
                  })}
                </div>
              </div>
            </div>
          </section>

          <AddInvestment
            busy={busy}
            onSearch={(q) => portfolio.searchAssets(q)}
            onAddMarket={(asset, quantity, price, date) =>
              run(
                async () => {
                  const id = await portfolio.addMarket({
                    ticker: asset.ticker,
                    quantity,
                    price,
                    date,
                  });
                  await placeBuilding(
                    id,
                    asset.mirror,
                    quantity * (asset.close ?? price),
                  );
                },
                t("portfolio.added", { what: mirrorLabel(asset.mirror) }),
              )
            }
            onAddFixed={(label, value, date) =>
              run(
                async () => {
                  const id = await portfolio.addFixedIncome({
                    label,
                    value,
                    date,
                  });
                  await placeBuilding(id, FIXED_INCOME_MIRROR, value);
                },
                t("portfolio.added", {
                  what: mirrorLabel(FIXED_INCOME_MIRROR),
                }),
              )
            }
          />

          <ImportStatement
            busy={busy}
            lookup={(tickers) => portfolio.getAssets(tickers)}
            describe={(asset) =>
              t("portfolio.becomes", { what: mirrorLabel(asset.mirror) })
            }
            onImport={(plan) =>
              run(
                () => importPlan(plan),
                t("import.done", {
                  count: plan.market.length + plan.fixed.length,
                }),
              )
            }
          />

          <section className="flex flex-col gap-2">
            <h2 className="font-bold">{t("portfolio.positions")}</h2>
            {positions.length === 0 && (
              <p className="text-sm text-gray-500">{t("portfolio.empty")}</p>
            )}
            {positions.map((p) => (
              <PositionCard
                key={p.id}
                position={p}
                busy={busy}
                onContribute={(input) =>
                  run(
                    () => portfolio.addContribution(p, input),
                    t("portfolio.contributed"),
                  )
                }
                onUpdateValue={(value) =>
                  run(
                    () => portfolio.updateFixedValue(p.id, value),
                    t("portfolio.updated"),
                  )
                }
                onRemove={() =>
                  run(() => portfolio.remove(p.id), t("portfolio.removed"))
                }
                onDividend={(input) =>
                  run(
                    () => portfolio.addDividend({ positionId: p.id, ...input }),
                    t("portfolio.dividend.saved"),
                  )
                }
              />
            ))}
          </section>
        </>
      )}

      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={`rounded-xl p-3 text-sm ${message.error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}
        >
          {message.text}
        </p>
      )}
    </main>
  );
}

function AddInvestment({
  busy,
  onSearch,
  onAddMarket,
  onAddFixed,
}: {
  busy: boolean;
  onSearch: (q: string) => Promise<AssetSearchResult[]>;
  onAddMarket: (
    asset: AssetSearchResult,
    quantity: number,
    price: number,
    date: string,
  ) => Promise<void>;
  onAddFixed: (label: string, value: number, date: string) => Promise<void>;
}) {
  const [tab, setTab] = useState<"market" | "fixed">("market");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AssetSearchResult[]>([]);
  const [asset, setAsset] = useState<AssetSearchResult | null>(null);
  const [quantity, setQuantity] = useState("");
  const [price, setPrice] = useState("");
  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  const [date, setDate] = useState(today());

  // Busca com uma pequena espera, para não consultar a cada letra.
  useEffect(() => {
    if (asset || query.trim().length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void onSearch(query).then((r) => {
        if (!cancelled) setResults(r);
      });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, asset, onSearch]);

  const qty = Number(quantity.replace(",", "."));
  const prc = Number(price.replace(",", "."));
  const val = Number(value.replace(",", "."));

  return (
    <section className={CARD}>
      <h2 className="font-bold">{t("portfolio.add.title")}</h2>
      <div className="flex gap-2" role="tablist">
        {(["market", "fixed"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`${BTN} ${tab === k ? "bg-emerald-600 text-white" : "bg-gray-100"}`}
          >
            {t(k === "market" ? "portfolio.add.market" : "portfolio.add.fixed")}
          </button>
        ))}
      </div>

      {tab === "market" ? (
        asset ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-2">
              <BuildingIcon slug={asset.mirror.buildingType} />
              <div className="flex flex-1 flex-col text-sm">
                <span className="font-extrabold">
                  {asset.ticker} · {asset.name}
                </span>
                <span className="text-xs text-gray-600">
                  {t("portfolio.becomes", { what: mirrorLabel(asset.mirror) })}
                </span>
              </div>
              <button
                type="button"
                className="text-xs underline"
                onClick={() => setAsset(null)}
              >
                {t("portfolio.add.change")}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-xs font-bold">
                {t("portfolio.add.quantity")}
                <input
                  inputMode="decimal"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className={INPUT}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold">
                {t("portfolio.add.price")}
                <input
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={INPUT}
                />
              </label>
              <label className="col-span-2 flex flex-col gap-1 text-xs font-bold">
                {t("portfolio.add.date")}
                <input
                  type="date"
                  value={date}
                  max={today()}
                  onChange={(e) => setDate(e.target.value)}
                  className={INPUT}
                />
              </label>
            </div>
            <button
              type="button"
              className={`${BTN} bg-emerald-600 text-white`}
              disabled={busy || !(qty > 0) || !(prc > 0)}
              onClick={() =>
                void onAddMarket(asset, qty, prc, date).then(() => {
                  setAsset(null);
                  setQuery("");
                  setQuantity("");
                  setPrice("");
                })
              }
            >
              {t("portfolio.add.save")}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <input
              placeholder={t("portfolio.add.search")}
              aria-label={t("portfolio.add.search")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={INPUT}
            />
            {query.trim().length >= 2 && (
              <ul className="flex flex-col gap-1" data-testid="asset-results">
                {results.map((r) => (
                  <li key={r.ticker}>
                    <button
                      type="button"
                      onClick={() => {
                        setAsset(r);
                        setPrice(
                          r.close ? String(r.close).replace(".", ",") : "",
                        );
                      }}
                      className="flex w-full items-center gap-2 rounded-xl border border-gray-100 p-2 text-left hover:bg-gray-50"
                    >
                      <BuildingIcon slug={r.mirror.buildingType} />
                      <span className="flex flex-1 flex-col text-sm">
                        <span className="font-bold">
                          {r.ticker}{" "}
                          <span className="font-normal text-gray-600">
                            {r.name}
                          </span>
                        </span>
                        <span className="text-xs text-gray-500">
                          {t("portfolio.becomes", {
                            what: mirrorLabel(r.mirror),
                          })}
                        </span>
                      </span>
                      {r.close !== null && (
                        <span className="text-sm font-semibold">
                          {formatBRL(r.close)}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-gray-600">
            {t("portfolio.add.fixedHint")}
          </p>
          <label className="flex flex-col gap-1 text-xs font-bold">
            {t("portfolio.add.label")}
            <input
              value={label}
              maxLength={60}
              onChange={(e) => setLabel(e.target.value)}
              className={INPUT}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-xs font-bold">
              {t("portfolio.add.value")}
              <input
                inputMode="decimal"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className={INPUT}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold">
              {t("portfolio.add.date")}
              <input
                type="date"
                value={date}
                max={today()}
                onChange={(e) => setDate(e.target.value)}
                className={INPUT}
              />
            </label>
          </div>
          <button
            type="button"
            className={`${BTN} bg-emerald-600 text-white`}
            disabled={busy || !label.trim() || !(val > 0)}
            onClick={() =>
              void onAddFixed(label.trim(), val, date).then(() => {
                setLabel("");
                setValue("");
              })
            }
          >
            {t("portfolio.add.save")}
          </button>
        </div>
      )}
    </section>
  );
}

function PositionCard({
  position: p,
  busy,
  onContribute,
  onUpdateValue,
  onRemove,
  onDividend,
}: {
  position: PortfolioPosition;
  busy: boolean;
  onContribute: (input: {
    quantity?: number;
    price?: number;
    amount?: number;
    date: string;
  }) => Promise<void>;
  onUpdateValue: (value: number) => Promise<void>;
  onRemove: () => Promise<void>;
  onDividend: (input: {
    amount: number;
    kind: DividendKind;
    date: string;
  }) => Promise<void>;
}) {
  const [open, setOpen] = useState<
    "contribute" | "value" | "dividend" | "remove" | null
  >(null);
  const [kind, setKind] = useState<DividendKind>(
    p.mirror.buildingType === "house" ? "rent" : "dividend",
  );
  const [a, setA] = useState("");
  const [b, setB] = useState(p.close ? String(p.close).replace(".", ",") : "");
  const [date, setDate] = useState(today());
  const value = positionValue(p);
  const level = levelForValue(value);
  const change = dayChange(p);
  const n1 = Number(a.replace(",", "."));
  const n2 = Number(b.replace(",", "."));

  return (
    <article className={CARD} data-testid="position">
      <div className="flex items-center gap-2">
        <BuildingIcon slug={p.mirror.buildingType} />
        <div className="flex flex-1 flex-col text-sm">
          <span className="font-extrabold">
            {p.ticker ? `${p.ticker} · ${p.name}` : p.name}
          </span>
          <span className="text-xs text-gray-500">{mirrorLabel(p.mirror)}</span>
        </div>
        <div className="text-right text-sm">
          <div className="font-extrabold">{formatBRL(value)}</div>
          {p.kind === "market" && (
            <div className={change >= 0 ? "text-green-700" : "text-red-600"}>
              {formatPct(change)}
            </div>
          )}
        </div>
      </div>
      {p.kind === "market" && (
        <p className="text-xs text-gray-500">
          {t("portfolio.position.detail", {
            quantity: String(p.quantity ?? 0).replace(".", ","),
            average: formatBRL(p.averagePrice ?? 0),
          })}
        </p>
      )}
      <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
        <span>
          {t("portfolio.position.level", { level, max: MAX_GROWTH_LEVEL })}
        </span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{ width: `${progressToNextLevel(value) * 100}%` }}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`${BTN} bg-emerald-100`}
          onClick={() => setOpen(open === "contribute" ? null : "contribute")}
        >
          {t("portfolio.position.contribute")}
        </button>
        {p.kind === "fixed_income" && (
          <button
            type="button"
            className={`${BTN} bg-sky-100`}
            onClick={() => setOpen(open === "value" ? null : "value")}
          >
            {t("portfolio.position.updateValue")}
          </button>
        )}
        {p.kind === "market" && (
          <button
            type="button"
            className={`${BTN} bg-yellow-100`}
            onClick={() => setOpen(open === "dividend" ? null : "dividend")}
          >
            {t("portfolio.position.dividend")}
          </button>
        )}
        <button
          type="button"
          className={`${BTN} bg-red-100`}
          onClick={() => setOpen(open === "remove" ? null : "remove")}
        >
          {t("portfolio.position.remove")}
        </button>
      </div>

      {open === "contribute" && (
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-xs font-bold">
            {t(
              p.kind === "market"
                ? "portfolio.add.quantity"
                : "portfolio.add.amount",
            )}
            <input
              inputMode="decimal"
              value={a}
              onChange={(e) => setA(e.target.value)}
              className={INPUT}
            />
          </label>
          {p.kind === "market" ? (
            <label className="flex flex-col gap-1 text-xs font-bold">
              {t("portfolio.add.price")}
              <input
                inputMode="decimal"
                value={b}
                onChange={(e) => setB(e.target.value)}
                className={INPUT}
              />
            </label>
          ) : (
            <span />
          )}
          <label className="flex flex-col gap-1 text-xs font-bold">
            {t("portfolio.add.date")}
            <input
              type="date"
              value={date}
              max={today()}
              onChange={(e) => setDate(e.target.value)}
              className={INPUT}
            />
          </label>
          <button
            type="button"
            className={`${BTN} self-end bg-emerald-600 text-white`}
            disabled={busy || !(n1 > 0) || (p.kind === "market" && !(n2 > 0))}
            onClick={() =>
              void onContribute(
                p.kind === "market"
                  ? { quantity: n1, price: n2, date }
                  : { amount: n1, date },
              ).then(() => setOpen(null))
            }
          >
            {t("portfolio.add.save")}
          </button>
        </div>
      )}
      {open === "value" && (
        <div className="flex gap-2">
          <input
            inputMode="decimal"
            aria-label={t("portfolio.add.value")}
            placeholder={t("portfolio.add.value")}
            value={a}
            onChange={(e) => setA(e.target.value)}
            className={`${INPUT} flex-1`}
          />
          <button
            type="button"
            className={`${BTN} bg-emerald-600 text-white`}
            disabled={busy || !(n1 > 0)}
            onClick={() => void onUpdateValue(n1).then(() => setOpen(null))}
          >
            {t("portfolio.add.save")}
          </button>
        </div>
      )}
      {open === "dividend" && (
        <div className="grid grid-cols-2 gap-2">
          <p className="col-span-2 text-xs text-gray-500">
            {t("portfolio.dividend.hint")}
          </p>
          <label className="flex flex-col gap-1 text-xs font-bold">
            {t("portfolio.dividend.amount")}
            <input
              inputMode="decimal"
              value={a}
              onChange={(e) => setA(e.target.value)}
              className={INPUT}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold">
            {t("portfolio.dividend.kind")}
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as DividendKind)}
              className={INPUT}
            >
              {(["dividend", "jcp", "rent", "interest"] as const).map((k) => (
                <option key={k} value={k}>
                  {t(`dividend.kind.${k}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold">
            {t("portfolio.dividend.date")}
            <input
              type="date"
              value={date}
              max={today()}
              onChange={(e) => setDate(e.target.value)}
              className={INPUT}
            />
          </label>
          <button
            type="button"
            className={`${BTN} self-end bg-yellow-400`}
            disabled={busy || !(n1 > 0)}
            onClick={() =>
              void onDividend({ amount: n1, kind, date }).then(() =>
                setOpen(null),
              )
            }
          >
            {t("portfolio.add.save")}
          </button>
        </div>
      )}
      {open === "remove" && (
        <div className="flex flex-col gap-2 rounded-xl bg-red-50 p-2 text-xs text-red-800">
          {t("portfolio.position.removeHint")}
          <button
            type="button"
            className={`${BTN} bg-red-600 text-white`}
            disabled={busy}
            onClick={() => void onRemove()}
          >
            {t("portfolio.position.removeConfirm")}
          </button>
        </div>
      )}
    </article>
  );
}
