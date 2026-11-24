"use client";

import { useEffect, useRef, useState } from "react";

import { formatBRL, formatPct } from "@/lib/format";
import { t } from "@/lib/i18n";

// Contador de patrimônio no topo da tela, estilo jogo: moeda dourada,
// número que "corre" até o valor novo e a variação do último pregão.

function AnimatedNumber({
  value,
  format,
}: {
  value: number;
  format: (n: number) => string;
}) {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const from = fromRef.current;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / 700);
      const eased = 1 - (1 - progress) ** 3;
      const current = from + (value - from) * eased;
      fromRef.current = current;
      setShown(current);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{format(shown)}</>;
}

export function WealthHud({
  total,
  lastChange,
  real = false,
  changeText,
  info,
}: {
  total: number;
  lastChange: number;
  /** true = carteira real declarada; false = simulação. */
  real?: boolean;
  /** Texto da variação (padrão: "no último pregão"). */
  changeText?: string;
  /** Explicação ao tocar no contador (padrão: a da simulação ou da carteira real). */
  info?: string;
}) {
  const [open, setOpen] = useState(false);
  const up = lastChange >= 0;

  return (
    <div className="pointer-events-auto relative flex shrink-0 flex-col items-end">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t("wealth.info.button")}
        className="flex items-center gap-2 rounded-full border-2 border-amber-300 bg-gradient-to-b from-slate-800 to-slate-900 py-1 pr-4 pl-1 text-white shadow-lg"
      >
        <span
          aria-hidden
          className="flex size-8 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-br from-yellow-300 to-amber-500 text-[10px] font-black text-amber-900 shadow-inner"
        >
          R$
        </span>
        <span className="flex flex-col items-start leading-tight">
          <span className="text-[10px] font-semibold tracking-wide text-amber-200 uppercase">
            {t("wealth.label")}
          </span>
          <span
            className="text-sm font-extrabold tabular-nums sm:text-base"
            data-testid="wealth-total"
          >
            <AnimatedNumber value={total} format={formatBRL} />
          </span>
        </span>
      </button>
      <div className="mt-1 flex max-w-[48vw] flex-wrap items-center justify-end gap-1 rounded-2xl bg-white/90 px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shadow sm:max-w-none sm:rounded-full sm:text-[11px]">
        <span className={up ? "text-green-700" : "text-red-600"}>
          {up ? "▲" : "▼"}{" "}
          {changeText ??
            t("wealth.lastTick", { change: formatPct(lastChange) })}
        </span>
        <span
          className={`rounded px-1 ${real ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
        >
          {real ? t("wealth.real") : t("wealth.simulated")}
        </span>
      </div>
      {open && (
        <div
          role="dialog"
          className="absolute top-full right-0 z-10 mt-10 w-72 rounded-2xl bg-white p-3 text-sm text-gray-700 shadow-xl"
        >
          <p>{info ?? (real ? t("wealth.realInfo") : t("wealth.info.body"))}</p>
          <p className="mt-2 text-xs text-gray-500">{t("disclaimer.text")}</p>
        </div>
      )}
    </div>
  );
}
