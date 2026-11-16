"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { choosableCareers, getCareer } from "@/config/careers";
import { WEALTH_BANDS, type WealthBand } from "@/config/growth";
import { INTRO_LINES } from "@/config/mentor";
import { t } from "@/lib/i18n";
import { AVATAR_OPTIONS, type Avatar } from "@/lib/profile/avatar";
import { ProfileError } from "@/lib/profile/repository";
import type { Profile, ProfilePatch } from "@/lib/profile/types";
import { usernameError } from "@/lib/profile/username";

import { AvatarView } from "../game/AvatarView";
import { CareerCard } from "../game/CareerCard";
import { MentorBubble } from "../game/Mentor";
import { useGameSession, type ReadySession } from "../game/useGameSession";

// Onboarding (PROMPT, seção 10): termos → avatar e nome → carreira → mentora.
// Cada passo é salvo no perfil; se o jogador sair no meio, volta de onde parou.

const TOTAL_STEPS = 4;

function firstPendingStep(profile: Profile): number {
  if (!profile.termsAcceptedAt) return 0;
  if (!profile.username) return 1;
  if (!profile.mainCareer) return 2;
  return 3;
}

export function Onboarding() {
  const { session, setProfile } = useGameSession();
  const router = useRouter();
  const done =
    session.status === "ready" &&
    Boolean(session.profile.onboardingCompletedAt);

  useEffect(() => {
    if (done) router.replace("/cidade");
  }, [done, router]);

  if (session.status === "loading" || done) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        {t("city.loading")}
      </div>
    );
  }
  return <Steps session={session} onProfile={setProfile} />;
}

function Steps({
  session,
  onProfile,
}: {
  session: ReadySession;
  onProfile: (p: Profile) => void;
}) {
  const router = useRouter();
  const profile = session.profile;
  const [step, setStep] = useState(() => firstPendingStep(profile));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [accepted, setAccepted] = useState(Boolean(profile.termsAcceptedAt));
  const [avatar, setAvatar] = useState<Avatar>(profile.avatar);
  const [username, setUsername] = useState(profile.username ?? "");
  const [career, setCareer] = useState<string | null>(profile.mainCareer);
  const [band, setBand] = useState<WealthBand | null>(profile.wealthBand);
  const [line, setLine] = useState(0);

  async function save(patch: ProfilePatch, next: () => void) {
    setSaving(true);
    setError(null);
    try {
      onProfile(await session.profileRepo.update(patch));
      next();
    } catch (e) {
      console.error("onboarding: save failed", e);
      setError(
        e instanceof ProfileError && e.code === "username_taken"
          ? t("username.error.taken")
          : t("onboarding.error"),
      );
    } finally {
      setSaving(false);
    }
  }

  const nameError = username ? usernameError(username) : null;
  const careerName = t(getCareer(career)?.nameKey ?? "career.saver");

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">{t("onboarding.title")}</h1>
        <span className="text-sm text-gray-500" data-testid="onboarding-step">
          {t("onboarding.step", { step: step + 1, total: TOTAL_STEPS })}
        </span>
      </header>
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-emerald-500" : "bg-gray-200"}`}
          />
        ))}
      </div>

      {step === 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{t("onboarding.terms.title")}</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {(
              [
                "onboarding.terms.point1",
                "onboarding.terms.point2",
                "onboarding.terms.point3",
              ] as const
            ).map((k) => (
              <li key={k} className="rounded-xl bg-white p-3 shadow-sm">
                {t(k)}
              </li>
            ))}
          </ul>
          <Link
            href="/termos"
            className="text-sm font-semibold text-emerald-700 underline"
            target="_blank"
          >
            {t("onboarding.terms.read")}
          </Link>
          <label className="flex items-start gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              className="mt-0.5 size-5 accent-emerald-600"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            {t("onboarding.terms.accept")}
          </label>
          <Primary
            disabled={!accepted || saving}
            onClick={() =>
              save({ termsAcceptedAt: new Date().toISOString() }, () =>
                setStep(1),
              )
            }
          >
            {saving ? t("onboarding.saving") : t("onboarding.continue")}
          </Primary>
        </section>
      )}

      {step === 1 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{t("onboarding.avatar.title")}</h2>
          <div className="flex justify-center">
            <AvatarView avatar={avatar} size={120} />
          </div>
          <Swatches
            label={t("onboarding.avatar.skin")}
            options={AVATAR_OPTIONS.skin}
            value={avatar.skin}
            onPick={(skin) => setAvatar({ ...avatar, skin })}
          />
          <Swatches
            label={t("onboarding.avatar.hair")}
            options={AVATAR_OPTIONS.hair}
            value={avatar.hair}
            onPick={(hair) => setAvatar({ ...avatar, hair })}
          />
          <Swatches
            label={t("onboarding.avatar.shirt")}
            options={AVATAR_OPTIONS.shirt}
            value={avatar.shirt}
            onPick={(shirt) => setAvatar({ ...avatar, shirt })}
          />
          <fieldset className="flex flex-col gap-1">
            <legend className="text-sm font-bold">
              {t("onboarding.avatar.hat")}
            </legend>
            <div className="flex flex-wrap gap-2">
              {AVATAR_OPTIONS.hat.map((hat) => (
                <button
                  key={hat}
                  type="button"
                  aria-pressed={avatar.hat === hat}
                  onClick={() => setAvatar({ ...avatar, hat })}
                  className={`rounded-xl border-2 px-3 py-1.5 text-sm font-semibold ${
                    avatar.hat === hat
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  {t(`avatar.hat.${hat}`)}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="flex flex-col gap-1 text-sm font-bold">
            {t("username.label")}
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={20}
              autoComplete="nickname"
              className="rounded-xl border-2 border-gray-200 bg-white px-3 py-2 text-base font-normal"
            />
            <span
              className={`text-xs font-normal ${nameError ? "text-red-600" : "text-gray-500"}`}
            >
              {nameError ? t(nameError) : t("username.hint")}
            </span>
          </label>
          <Nav
            onBack={() => setStep(0)}
            next={
              <Primary
                disabled={!username || Boolean(nameError) || saving}
                onClick={() =>
                  save({ avatar, username: username.trim() }, () => setStep(2))
                }
              >
                {saving ? t("onboarding.saving") : t("onboarding.continue")}
              </Primary>
            }
          />
        </section>
      )}

      {step === 2 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{t("onboarding.career.title")}</h2>
          <p className="text-sm text-gray-600">
            {t("onboarding.career.subtitle")}
          </p>
          <fieldset className="flex flex-col gap-1 rounded-2xl bg-white p-3 shadow-sm">
            <legend className="sr-only">{t("onboarding.band.title")}</legend>
            <span className="text-sm font-bold">
              {t("onboarding.band.title")}
            </span>
            <span className="text-xs text-gray-500">
              {t("onboarding.band.hint")}
            </span>
            <div className="mt-1 flex flex-wrap gap-2">
              {WEALTH_BANDS.map((b) => (
                <button
                  key={b}
                  type="button"
                  aria-pressed={band === b}
                  onClick={() => setBand(b)}
                  className={`rounded-xl border-2 px-3 py-1.5 text-sm font-semibold ${
                    band === b
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  {t(`onboarding.band.${b}`)}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-col gap-2">
            {choosableCareers().map((c) => (
              <CareerCard
                key={c.slug}
                career={c}
                selected={career === c.slug}
                onSelect={() => setCareer(c.slug)}
              />
            ))}
          </div>
          <div className="bg-background sticky bottom-0 -mx-4 border-t border-black/5 px-4 pt-2 pb-3">
            <Nav
              onBack={() => setStep(1)}
              next={
                <Primary
                  disabled={!career || saving}
                  onClick={() =>
                    save(
                      { mainCareer: career, wealthBand: band ?? "undisclosed" },
                      () => setStep(3),
                    )
                  }
                >
                  {saving ? t("onboarding.saving") : t("onboarding.continue")}
                </Primary>
              }
            />
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">{t("onboarding.mentor.title")}</h2>
          <div className="flex items-center justify-center">
            <AvatarView avatar={profile.avatar} size={80} />
          </div>
          <MentorBubble
            text={t(INTRO_LINES[line]!, {
              name: profile.username ?? "",
              career: careerName,
            })}
            {...(line < INTRO_LINES.length - 1
              ? {
                  actionLabel: t("mentor.next"),
                  onAction: () => setLine(line + 1),
                }
              : {})}
          />
          {line === INTRO_LINES.length - 1 && (
            <Primary
              disabled={saving}
              onClick={() =>
                save({ onboardingCompletedAt: new Date().toISOString() }, () =>
                  router.push("/cidade"),
                )
              }
            >
              {saving ? t("onboarding.saving") : t("onboarding.finish")}
            </Primary>
          )}
          <button
            type="button"
            className="text-sm text-gray-500 underline"
            onClick={() => setStep(2)}
          >
            {t("onboarding.back")}
          </button>
        </section>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </main>
  );
}

function Primary({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-2xl bg-emerald-600 px-5 py-3 text-base font-extrabold text-white shadow active:translate-y-px disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function Nav({ onBack, next }: { onBack: () => void; next: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={onBack}
        className="rounded-2xl bg-gray-200 px-4 py-3 text-sm font-bold"
      >
        {t("onboarding.back")}
      </button>
      {next}
    </div>
  );
}

function Swatches({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onPick: (color: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`${label} ${color}`}
            aria-pressed={value === color}
            onClick={() => onPick(color)}
            className={`size-9 rounded-full border-4 ${value === color ? "border-emerald-500" : "border-white"} shadow`}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </fieldset>
  );
}
