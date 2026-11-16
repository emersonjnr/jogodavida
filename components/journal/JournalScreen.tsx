"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  buildJournal,
  type JournalEntry,
  type JournalTone,
} from "@/lib/journal/journal";
import { t } from "@/lib/i18n";

import { BuildingIcon } from "../city/BuildingIcon";
import { useGameSession, type ReadySession } from "../game/useGameSession";

// Diário da cidade: notícias geradas a partir da carteira, do histórico de
// preços, dos aportes e dos proventos (lib/journal/journal.ts).

const TONE_STYLE: Record<JournalTone, string> = {
  up: "border-l-green-500",
  down: "border-l-red-400",
  level: "border-l-amber-400",
  seed: "border-l-lime-500",
  harvest: "border-l-yellow-400",
};

/** Histórico dos últimos 35 dias é suficiente para comparar semanas. */
const HISTORY_DAYS = 35;

export function JournalScreen() {
  const { session } = useGameSession();
  if (session.status === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        {t("city.loading")}
      </div>
    );
  }
  return <Journal session={session} />;
}

function Journal({ session }: { session: ReadySession }) {
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const { portfolio, positions, contributions, dividends } = session;
    let cancelled = false;
    const since = new Date(Date.now() - HISTORY_DAYS * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const tickers = positions
      .map((p) => p.ticker)
      .filter((x): x is string => Boolean(x));
    const load = portfolio
      ? portfolio.priceHistory(tickers, since)
      : Promise.resolve(new Map());
    load
      .then((history) => {
        if (!cancelled)
          setEntries(
            buildJournal({ positions, history, contributions, dividends }),
          );
      })
      .catch((e: unknown) => {
        console.error("journal:", e);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [session]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">{t("journal.title")}</h1>
        <Link
          href="/cidade"
          className="text-sm font-bold text-emerald-700 underline"
        >
          {t("account.backToCity")}
        </Link>
      </header>
      <p className="text-sm text-gray-600">{t("journal.intro")}</p>
      {failed && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {t("portfolio.error")}
        </p>
      )}
      {entries === null && !failed && (
        <p className="text-sm text-gray-500">{t("city.loading")}</p>
      )}
      {entries?.length === 0 && (
        <p className="rounded-2xl bg-white p-4 text-sm shadow-sm">
          {t("journal.empty")}
        </p>
      )}
      <ol className="flex flex-col gap-2" data-testid="journal">
        {entries?.map((e) => (
          <li
            key={e.id}
            className={`flex items-center gap-3 rounded-2xl border-l-4 bg-white p-3 shadow-sm ${TONE_STYLE[e.tone]}`}
          >
            <BuildingIcon slug={e.buildingType} />
            <div className="flex flex-1 flex-col">
              <span className="text-xs text-gray-500">
                {new Date(`${e.date}T12:00:00Z`).toLocaleDateString("pt-BR", {
                  timeZone: "UTC",
                })}
              </span>
              <span className="text-sm">{e.text}</span>
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}
