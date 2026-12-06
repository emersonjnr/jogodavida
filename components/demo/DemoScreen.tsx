"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { CityGameHandle } from "@/game/types";
import {
  DEMO_BEATS,
  DEMO_MONTHLY,
  DEMO_MONTHS,
  demoFrame,
  type DemoFrame,
} from "@/lib/demo/story";
import { formatBRL, formatPct } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { MessageKey } from "@/locales/pt-BR";

import { WealthHud } from "../city/WealthHud";
import { OwlIcon } from "../game/Mentor";
import { useCityTheme } from "@/lib/city/theme-preference";

import { ThemePicker } from "../city/ThemePicker";
import { ReadOnlyCity } from "../social/ReadOnlyCity";
import { MapLegend } from "./MapLegend";

// Cidade de exemplo (sem login, sem banco): a história fictícia da Ana,
// tocada mês a mês como uma linha do tempo. Serve para quem chega pelo link
// ver o jogo funcionando sem cadastrar nada.

/** Quanto tempo cada mês fica na tela: mais nos momentos com explicação. */
const STEP_MS = 1800;
const BEAT_MS = 6500;
/** Quantos "+x%" sobem por mês (para não poluir a cidade). */
const PULSES_PER_MONTH = 3;

function clampMonth(n: number): number {
  return Math.min(DEMO_MONTHS, Math.max(1, Math.round(n)));
}

function beatText(frame: DemoFrame): { title: string; body: string } {
  const key = `demo.beat.${frame.beat}` as const;
  return {
    title: t(`${key}.title` as MessageKey),
    body: t(`${key}.body` as MessageKey, {
      invested: formatBRL(frame.invested),
      total: formatBRL(frame.total),
    }),
  };
}

const CONTROL_BASE =
  "flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-black shadow-sm active:translate-y-px disabled:opacity-40";
const CONTROL = `${CONTROL_BASE} bg-gray-100 text-gray-700`;

export function DemoScreen() {
  const theme = useCityTheme();
  const params = useSearchParams();
  // ?mes=15 abre num mês; ?auto=0 começa pausado (útil para prints).
  const [month, setMonth] = useState(() =>
    clampMonth(Number(params.get("mes") ?? 1) || 1),
  );
  const [playing, setPlaying] = useState(() => params.get("auto") !== "0");
  // ?ui=0 esconde os painéis (só a cidade, para imagens e vídeos).
  const showUi = params.get("ui") !== "0";
  const [ready, setReady] = useState(false);
  const [legend, setLegend] = useState(false);
  const gameRef = useRef<CityGameHandle | null>(null);

  const frame = useMemo(() => demoFrame(month), [month]);
  const isBeat = (DEMO_BEATS as readonly number[]).includes(month);
  const ended = month >= DEMO_MONTHS;

  // Toca a história: avança um mês por vez e para no fim.
  useEffect(() => {
    if (!playing || !ready || ended) return;
    const timer = setTimeout(
      () => {
        const next = clampMonth(month + 1);
        setMonth(next);
        if (next >= DEMO_MONTHS) setPlaying(false);
      },
      isBeat ? BEAT_MS : STEP_MS,
    );
    return () => clearTimeout(timer);
  }, [playing, ready, ended, month, isBeat]);

  // A cada mês, as construções mostram a variação e as colheitas sobem.
  useEffect(() => {
    if (!ready) return;
    const changes = [...frame.changes.entries()]
      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
      .slice(0, PULSES_PER_MONTH)
      .map(([id, change]) => ({
        id,
        text: formatPct(change),
        positive: change >= 0,
      }));
    const harvests = [...frame.harvests.entries()].map(([id, amount]) => ({
      id,
      text: t("journal.harvestPulse", { amount: formatBRL(amount) }),
      positive: true,
    }));
    const first = setTimeout(() => gameRef.current?.pulse(changes), 250);
    const second = setTimeout(() => gameRef.current?.pulse(harvests), 1100);
    return () => {
      clearTimeout(first);
      clearTimeout(second);
    };
  }, [ready, frame]);

  const onReady = useCallback((game: CityGameHandle) => {
    gameRef.current = game;
    setReady(true);
  }, []);

  const go = (next: number) => {
    setPlaying(false);
    setMonth(clampMonth(next));
  };

  const togglePlay = () => {
    if (ended) {
      setMonth(1);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  const beat = beatText(frame);
  const storm = frame.weather === "storm";

  return (
    <div
      className="flex flex-1 flex-col bg-sky-400"
      data-testid="demo-screen"
      data-state={ready ? "ready" : "loading"}
      data-month={month}
    >
      <div
        className="relative flex-1 overflow-hidden"
        style={{ minHeight: showUi ? "52vh" : "80vh" }}
      >
        <ReadOnlyCity
          buildings={frame.layout.buildings}
          extras={frame.extras}
          onReady={onReady}
        />

        {/* Tempo fechado quando o mercado cai */}
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-0 bg-slate-800 transition-opacity duration-1000 ${
            storm
              ? "opacity-45"
              : frame.weather === "clearing"
                ? "opacity-15"
                : "opacity-0"
          }`}
        />
        <div
          aria-hidden
          className={`demo-rain pointer-events-none absolute inset-0 transition-opacity duration-1000 ${storm ? "opacity-100" : "opacity-0"}`}
        />

        {showUi && (
          <div className="pointer-events-none absolute inset-x-0 top-0 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col items-start gap-2">
                <div className="pointer-events-auto rounded-2xl border-2 border-white/70 bg-white/90 px-3 py-1.5 text-xs text-gray-800 shadow-lg sm:text-sm">
                  <div className="font-extrabold">{t("demo.page.title")}</div>
                  <div>
                    {t("demo.persona")}{" "}
                    <span className="rounded bg-amber-100 px-1 text-[11px] font-bold text-amber-800">
                      {t("demo.fictional")}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {t("demo.monthly", { amount: formatBRL(DEMO_MONTHLY) })}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full border-2 border-white bg-violet-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-lg"
                    data-testid="demo-level"
                  >
                    {t("demo.stats.level", { level: frame.progress.level })}
                  </span>
                  <Link
                    href="/"
                    className="pointer-events-auto rounded-full border-2 border-white bg-white/90 px-3 py-1.5 text-xs font-extrabold text-gray-700 shadow-lg"
                  >
                    {t("demo.cta.home")}
                  </Link>
                  <ThemePicker theme={theme} />
                </div>
                {storm && (
                  <div
                    role="status"
                    className="rounded-xl bg-slate-900/85 px-3 py-2 text-sm font-bold text-white shadow-lg"
                    data-testid="demo-storm"
                  >
                    {t("demo.weather.storm")}
                  </div>
                )}
              </div>
              <WealthHud
                total={frame.total}
                lastChange={frame.monthChange}
                changeText={t("demo.hud.change", {
                  change: formatPct(frame.monthChange),
                })}
                info={t("demo.hud.info")}
              />
            </div>
          </div>
        )}
        {showUi && legend && (
          <div className="absolute inset-x-0 bottom-0 mx-auto max-w-2xl p-3">
            <MapLegend onClose={() => setLegend(false)} />
          </div>
        )}
      </div>

      {showUi && (
        <section className="relative z-10 -mt-5 rounded-t-3xl bg-white px-3 pt-3 pb-4 text-gray-800 shadow-[0_-8px_24px_rgb(0_0_0/0.12)]">
          <div className="mx-auto max-w-2xl">
            <div className="flex items-start gap-2" data-testid="demo-beat">
              <OwlIcon size={44} />
              <div className="flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span
                    className="font-extrabold text-amber-900"
                    data-testid="demo-beat-title"
                  >
                    {beat.title}
                  </span>
                  <span
                    className="text-xs font-bold text-gray-500"
                    data-testid="demo-month"
                  >
                    {t("demo.month", { month, total: DEMO_MONTHS })}
                  </span>
                </div>
                <p className="mt-0.5 text-sm leading-snug">{beat.body}</p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                className={CONTROL}
                onClick={() => go(month - 1)}
                disabled={month <= 1}
                aria-label={t("demo.prev")}
                data-testid="demo-prev"
              >
                ‹
              </button>
              <button
                type="button"
                className={`${CONTROL_BASE} bg-emerald-600 text-white`}
                onClick={togglePlay}
                aria-label={
                  ended
                    ? t("demo.restart")
                    : playing
                      ? t("demo.pause")
                      : t("demo.play")
                }
                data-testid="demo-play"
                data-playing={playing}
              >
                {ended ? "↺" : playing ? "❚❚" : "▶"}
              </button>
              <button
                type="button"
                className={CONTROL}
                onClick={() => go(month + 1)}
                disabled={ended}
                aria-label={t("demo.next")}
                data-testid="demo-next"
              >
                ›
              </button>
              <input
                type="range"
                min={1}
                max={DEMO_MONTHS}
                value={month}
                onChange={(e) => go(Number(e.target.value))}
                aria-label={t("demo.slider")}
                className="min-w-0 flex-1 accent-emerald-600"
                data-testid="demo-slider"
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-gray-600">
                {t("demo.stats.invested", {
                  amount: formatBRL(frame.invested),
                })}
              </span>
              <button
                type="button"
                onClick={() => setLegend((v) => !v)}
                className="rounded-full bg-sky-100 px-3 py-1 font-bold text-sky-800"
                aria-expanded={legend}
                data-testid="demo-legend"
              >
                {t("demo.legend.open")}
              </button>
              <Link
                href="/comecar"
                className={`ml-auto rounded-full px-4 py-1.5 font-extrabold text-white shadow ${ended ? "bg-emerald-600 text-sm" : "bg-emerald-500"}`}
                data-testid="demo-cta"
              >
                {t("demo.cta.start")}
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
