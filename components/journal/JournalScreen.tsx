"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import {
  buildJournal,
  type JournalEntry,
  type JournalTone,
} from "@/lib/journal/journal";
import { t } from "@/lib/i18n";
import { progressFor } from "@/lib/scoring/session";

import { MentorError } from "@/lib/mentor/repository";

import { BuildingIcon } from "../city/BuildingIcon";
import { OwlIcon } from "../game/Mentor";
import { RichText } from "../mentor/RichText";
import { mentorErrorText } from "../mentor/texts";
import { useGameSession, type ReadySession } from "../game/useGameSession";
import { achievementName } from "../progress/texts";

// Diário da cidade: notícias geradas a partir da carteira, do histórico de
// preços, dos aportes e dos proventos (lib/journal/journal.ts).

const TONE_STYLE: Record<JournalTone, string> = {
  up: "border-l-green-500",
  down: "border-l-red-400",
  level: "border-l-amber-400",
  seed: "border-l-lime-500",
  harvest: "border-l-yellow-400",
  achievement: "border-l-violet-500",
};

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
  // O histórico de preços (cerca de 1 ano) já vem carregado com a sessão.
  const entries = useMemo<JournalEntry[]>(() => {
    const { positions, contributions, dividends, history } = session;
    const progress = progressFor({
      positions,
      contributions,
      dividends,
      accountCreatedAt: session.profile.createdAt,
      history,
      lessons: session.lessons,
    });
    const achievements: JournalEntry[] = progress.achievements.flatMap((a) =>
      a.unlockedOn
        ? [
            {
              id: `achievement-${a.id}`,
              date: a.unlockedOn,
              tone: "achievement" as const,
              buildingType: "statue",
              text: t("journal.achievement", { name: achievementName(a.id) }),
            },
          ]
        : [],
    );
    return buildJournal({
      positions,
      history,
      contributions,
      dividends,
      extra: achievements,
    });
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
      {entries.length === 0 && (
        <p className="rounded-2xl bg-white p-4 text-sm shadow-sm">
          {t("journal.empty")}
        </p>
      )}
      <ol className="flex flex-col gap-2" data-testid="journal">
        {entries.map((e) => (
          <li
            key={e.id}
            className={`flex items-start gap-3 rounded-2xl border-l-4 bg-white p-3 shadow-sm ${TONE_STYLE[e.tone]}`}
          >
            <BuildingIcon slug={e.buildingType} />
            <div className="flex flex-1 flex-col">
              <span className="text-xs text-gray-500">
                {new Date(`${e.date}T12:00:00Z`).toLocaleDateString("pt-BR", {
                  timeZone: "UTC",
                })}
              </span>
              <span className="text-sm">{e.text}</span>
              {session.mentor && e.explain && (
                <Explain session={session} entry={e} />
              )}
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}

type ExplainState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; text: string }
  | { status: "error"; text: string };

/** "Por que, Cora?": a mentora explica o acontecimento (IA, com cache). */
function Explain({
  session,
  entry,
}: {
  session: ReadySession;
  entry: JournalEntry;
}) {
  const [state, setState] = useState<ExplainState>({ status: "idle" });

  async function ask() {
    if (!session.mentor || !entry.explain) return;
    setState({ status: "loading" });
    try {
      const text = await session.mentor.explain(entry.explain);
      setState({ status: "done", text });
    } catch (e) {
      const code = e instanceof MentorError ? e.code : "unknown";
      setState({ status: "error", text: mentorErrorText(code) });
    }
  }

  if (state.status === "idle" || state.status === "loading")
    return (
      <button
        type="button"
        onClick={() => void ask()}
        disabled={state.status === "loading"}
        data-testid="explain-button"
        className="mt-1 self-start rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 disabled:opacity-60"
      >
        {state.status === "loading"
          ? t("mentor.ai.thinking")
          : t("journal.explain")}
      </button>
    );
  return (
    <div
      className="mt-2 flex items-start gap-2 rounded-xl bg-amber-50 p-2 text-sm"
      data-testid="explain-answer"
    >
      <OwlIcon size={32} />
      <div className="flex flex-col gap-1">
        <div>
          {state.status === "done" ? (
            <RichText text={state.text} />
          ) : (
            state.text
          )}
        </div>
        {state.status === "done" && (
          <p className="text-xs text-gray-500">{t("mentor.ai.disclaimer")}</p>
        )}
      </div>
    </div>
  );
}
