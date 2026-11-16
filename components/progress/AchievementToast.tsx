"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import type { AchievementId } from "@/config/progression";
import { t } from "@/lib/i18n";
import type { Achievement } from "@/lib/scoring/progress";

import { achievementName } from "./texts";

const SEEN_KEY = "patrimonio-city:seen-achievements:v1";

function readSeen(): Set<string> | null {
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return null;
  }
}

function saveSeen(ids: readonly string[]): void {
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
  } catch {
    // sem armazenamento: o aviso só não fica lembrado
  }
}

/**
 * Comemora conquistas novas (que este navegador ainda não mostrou).
 * Guardar "o que já vi" no navegador é só conveniência: as conquistas em si
 * são recalculadas a partir dos dados do jogador.
 */
export function AchievementToast({
  achievements,
}: {
  achievements: readonly Achievement[];
}) {
  const [fresh, setFresh] = useState<AchievementId[]>([]);

  useEffect(() => {
    const seen = readSeen();
    if (!seen) return;
    const news = achievements
      .filter((a) => a.unlockedOn && !seen.has(a.id))
      .map((a) => a.id);
    if (news.length === 0) return;
    // mostra depois da cidade aparecer, para chamar atenção
    const timer = setTimeout(() => setFresh(news), 1200);
    return () => clearTimeout(timer);
  }, [achievements]);

  // Só marca como "visto" depois de aparecer de verdade na tela.
  // (Marcar antes falha no modo de desenvolvimento do React, que roda o
  // efeito acima duas vezes: a segunda já não acharia nada novo.)
  useEffect(() => {
    if (fresh.length === 0) return;
    const seen = readSeen();
    if (seen) saveSeen([...new Set([...seen, ...fresh])]);
  }, [fresh]);

  if (fresh.length === 0) return null;
  return (
    <div
      role="status"
      className="pointer-events-auto flex items-center gap-3 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-100 px-3 py-2 shadow-xl"
      data-testid="achievement-toast"
    >
      <span aria-hidden className="text-2xl">
        🏆
      </span>
      <span className="flex flex-col text-sm text-amber-950">
        <span className="font-extrabold">
          {fresh.length === 1
            ? t("progress.toast.one")
            : t("progress.toast.many", { count: fresh.length })}
        </span>
        <span>{fresh.map(achievementName).join(" · ")}</span>
      </span>
      <Link
        href="/progresso"
        className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white"
      >
        {t("progress.toast.see")}
      </Link>
      <button
        type="button"
        onClick={() => setFresh([])}
        aria-label={t("city.selected.close")}
        className="px-1 text-amber-900"
      >
        ✕
      </button>
    </div>
  );
}
