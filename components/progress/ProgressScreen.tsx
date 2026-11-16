"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { choosableCareers, getCareer } from "@/config/careers";
import {
  DIVERSIFICATION_BONUSES,
  SECONDARY_CAREER_LEVELS,
  TENURE_MONTHS_CAP,
  TENURE_POINTS_PER_MONTH,
} from "@/config/progression";
import { t } from "@/lib/i18n";
import { progressFor } from "@/lib/scoring/session";

import { BuildingIcon } from "../city/BuildingIcon";
import { useGameSession, type ReadySession } from "../game/useGameSession";
import {
  ACHIEVEMENT_ICONS,
  achievementHow,
  achievementName,
  bonusName,
  XP_ICONS,
  xpSourceName,
  xpSourceRule,
} from "./texts";

// Tela "Meu progresso": nível da cidade, de onde veio cada ponto de XP,
// conquistas, bônus de diversificação e carreiras secundárias.

const CARD = "flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm";

function formatDate(date: string): string {
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}

export function ProgressScreen() {
  const { session } = useGameSession();
  if (session.status === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        {t("city.loading")}
      </div>
    );
  }
  return <ProgressView session={session} />;
}

function ProgressView({ session }: { session: ReadySession }) {
  const [profile, setProfile] = useState(session.profile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const progress = useMemo(
    () =>
      progressFor({
        positions: session.positions,
        contributions: session.contributions,
        dividends: session.dividends,
        accountCreatedAt: session.profile.createdAt,
        history: session.history,
        lessons: session.lessons,
      }),
    [session],
  );

  const span = Math.max(1, progress.levelTo - progress.levelFrom);
  const pct = Math.min(
    100,
    ((progress.points - progress.levelFrom) / span) * 100,
  );
  const unlockedCount = progress.achievements.filter(
    (a) => a.unlockedOn,
  ).length;
  const nextBonus = DIVERSIFICATION_BONUSES.find(
    (b) => progress.sectors.length < b.sectors,
  );

  const secondary = profile.secondaryCareers;
  const options = choosableCareers().filter(
    (c) =>
      c.available &&
      c.slug !== profile.mainCareer &&
      !secondary.includes(c.slug),
  );
  const freeSlots = Math.max(0, progress.secondarySlots - secondary.length);

  async function saveSecondary(next: string[]) {
    setSaving(true);
    setError(false);
    try {
      setProfile(await session.profileRepo.update({ secondaryCareers: next }));
    } catch (e) {
      console.error("progress: save failed", e);
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">{t("progress.title")}</h1>
        <Link
          href="/cidade"
          className="text-sm font-bold text-emerald-700 underline"
        >
          {t("account.backToCity")}
        </Link>
      </header>

      {/* ---------- nível ---------- */}
      <section className={CARD} data-testid="progress-level">
        <div className="flex items-center gap-4">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 text-3xl font-black text-amber-950 shadow-inner">
            {progress.level}
          </span>
          <div className="flex flex-1 flex-col gap-1">
            <span className="text-lg font-extrabold">
              {t("progress.level", { level: progress.level })}
            </span>
            <div className="h-3 overflow-hidden rounded-full bg-violet-100">
              <div
                className="h-full rounded-full bg-violet-600"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-xs text-gray-600">
              {t("progress.toNext", {
                points: progress.levelTo - progress.points,
                level: progress.level + 1,
              })}
            </span>
          </div>
        </div>
        <p className="rounded-xl bg-violet-50 p-3 text-sm text-violet-950">
          {t("progress.explain")}
        </p>
      </section>

      {/* ---------- de onde veio o XP ---------- */}
      <section className={CARD}>
        <h2 className="font-bold">
          {t("progress.xp.title", { xp: progress.xp })}
        </h2>
        <ul className="flex flex-col gap-2" data-testid="xp-items">
          {progress.items.map((item) => (
            <li
              key={item.source}
              className="flex items-start gap-3 rounded-xl border border-gray-100 p-2"
            >
              <span aria-hidden className="text-xl">
                {XP_ICONS[item.source]}
              </span>
              <span className="flex flex-1 flex-col">
                <span className="text-sm font-bold">
                  {xpSourceName(item.source)}
                </span>
                <span className="text-xs text-gray-600">
                  {xpSourceRule(item.source)}
                </span>
              </span>
              <span
                className={`text-sm font-extrabold tabular-nums ${item.xp > 0 ? "text-violet-700" : "text-gray-400"}`}
              >
                +{item.xp}
              </span>
            </li>
          ))}
          <li className="flex items-start gap-3 rounded-xl border border-dashed border-gray-200 p-2">
            <span aria-hidden className="text-xl">
              🏠
            </span>
            <span className="flex flex-1 flex-col">
              <span className="text-sm font-bold">
                {t("progress.tenure", { months: progress.tenureMonths })}
              </span>
              <span className="text-xs text-gray-600">
                {t("progress.tenure.rule", {
                  points: TENURE_POINTS_PER_MONTH,
                  cap: TENURE_MONTHS_CAP,
                })}
              </span>
            </span>
            <span className="text-sm font-extrabold text-violet-700 tabular-nums">
              +{progress.tenurePoints}
            </span>
          </li>
        </ul>
        <p className="text-xs text-gray-500">{t("progress.xp.fair")}</p>
      </section>

      {/* ---------- conquistas ---------- */}
      <section className={CARD}>
        <h2 className="font-bold">
          {t("progress.achievements", {
            count: unlockedCount,
            total: progress.achievements.length,
          })}
        </h2>
        <ul
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          data-testid="achievements"
        >
          {progress.achievements.map((a) => (
            <li
              key={a.id}
              data-unlocked={a.unlockedOn ? "true" : "false"}
              className={`flex gap-3 rounded-xl border-2 p-3 ${a.unlockedOn ? "border-amber-300 bg-amber-50" : "border-gray-100 bg-gray-50"}`}
            >
              <span
                aria-hidden
                className={`text-2xl ${a.unlockedOn ? "" : "opacity-40 grayscale"}`}
              >
                {ACHIEVEMENT_ICONS[a.id]}
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-bold">
                  {achievementName(a.id)}
                </span>
                <span className="text-xs text-gray-600">
                  {a.unlockedOn
                    ? t("progress.unlockedOn", {
                        date: formatDate(a.unlockedOn),
                      })
                    : achievementHow(a.id)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- diversificação ---------- */}
      <section className={CARD} data-testid="diversification">
        <h2 className="font-bold">
          {t("progress.sectors", { count: progress.sectors.length })}
        </h2>
        {progress.sectors.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {progress.sectors.map((slug) => {
              const c = getCareer(slug);
              return (
                <li
                  key={slug}
                  className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900"
                >
                  {c ? t(c.nameKey) : slug}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-gray-600">{t("progress.sectors.none")}</p>
        )}
        <ul className="grid grid-cols-3 gap-2">
          {DIVERSIFICATION_BONUSES.map((b) => {
            const got = progress.bonuses.includes(b.slug);
            return (
              <li
                key={b.slug}
                className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2 text-center ${got ? "border-emerald-300 bg-emerald-50" : "border-gray-100 opacity-60"}`}
              >
                <BuildingIcon slug={b.slug} />
                <span className="text-xs font-bold">{bonusName(b.slug)}</span>
                <span className="text-[11px] text-gray-600">
                  {got
                    ? t("progress.bonus.got")
                    : t("progress.bonus.need", { sectors: b.sectors })}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-gray-600">
          {nextBonus
            ? t("progress.bonus.next", {
                missing: nextBonus.sectors - progress.sectors.length,
                name: bonusName(nextBonus.slug),
              })
            : t("progress.bonus.all")}
        </p>
        <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-950">
          {t("progress.diversification.explain")}
        </p>
      </section>

      {/* ---------- carreiras secundárias ---------- */}
      <section className={CARD} data-testid="secondary-careers">
        <h2 className="font-bold">{t("progress.careers.title")}</h2>
        <p className="text-xs text-gray-600">
          {t("progress.careers.explain", {
            levels: SECONDARY_CAREER_LEVELS.join(", "),
          })}
        </p>
        <ul className="flex flex-col gap-2">
          {secondary.map((slug) => {
            const c = getCareer(slug);
            return (
              <li
                key={slug}
                className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2"
              >
                {c?.buildings[0] && <BuildingIcon slug={c.buildings[0]} />}
                <span className="flex-1 text-sm font-bold">
                  {c ? t(c.nameKey) : slug}
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void saveSecondary(secondary.filter((s) => s !== slug))
                  }
                  className="rounded-lg bg-white px-2 py-1 text-xs font-bold text-gray-700 shadow-sm disabled:opacity-40"
                >
                  {t("progress.careers.close")}
                </button>
              </li>
            );
          })}
        </ul>
        {freeSlots > 0 && options.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">
              {t("progress.careers.choose", { count: freeSlots })}
            </p>
            <div className="flex flex-wrap gap-2">
              {options.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  disabled={saving}
                  onClick={() => void saveSecondary([...secondary, c.slug])}
                  className="flex items-center gap-2 rounded-xl border-2 border-gray-100 bg-white px-3 py-2 text-sm font-bold shadow-sm disabled:opacity-40"
                >
                  {c.buildings[0] && <BuildingIcon slug={c.buildings[0]} />}
                  {t(c.nameKey)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          freeSlots === 0 && (
            <p className="text-xs text-gray-500">
              {progress.secondarySlots < SECONDARY_CAREER_LEVELS.length
                ? t("progress.careers.nextSlot", {
                    level: SECONDARY_CAREER_LEVELS[progress.secondarySlots]!,
                  })
                : t("progress.careers.allSlots")}
            </p>
          )
        )}
        {error && (
          <p className="rounded-xl bg-red-50 p-2 text-sm text-red-700">
            {t("city.saveError")}
          </p>
        )}
      </section>
    </main>
  );
}
