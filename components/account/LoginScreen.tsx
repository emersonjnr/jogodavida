"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { GAME_NAME } from "@/config/constants";
import {
  authErrorKey,
  EMAIL_PATTERN,
  googleEnabled,
  signInWithEmail,
  verifyEmailCode,
} from "@/lib/auth/account";
import { t } from "@/lib/i18n";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { MessageKey } from "@/locales/pt-BR";

import { OwlIcon } from "../game/Mentor";

// Tela de entrada para quem já tem cidade (outro aparelho, navegador novo).
// Login sem senha: link ou código por e-mail (lib/auth/account.ts).

const PERKS = [
  { icon: "🏙️", key: "login.perk.grow" },
  { icon: "🤝", key: "login.perk.friends" },
  { icon: "🦉", key: "login.perk.mentor" },
] as const satisfies readonly { icon: string; key: MessageKey }[];

const INPUT =
  "w-full rounded-2xl border-2 border-gray-200 bg-white px-4 py-3 text-base outline-none focus:border-emerald-500";
const PRIMARY =
  "w-full rounded-2xl bg-emerald-600 px-6 py-3 text-lg font-extrabold text-white shadow-lg hover:bg-emerald-700 active:translate-y-px disabled:opacity-40";

export function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = EMAIL_PATTERN.test(email.trim());

  async function send() {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error: e } = await signInWithEmail(supabase, email.trim());
    setBusy(false);
    if (e) setError(t(authErrorKey(e)));
    else setSent(true);
  }

  async function verify() {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error: e } = await verifyEmailCode(
      supabase,
      email.trim(),
      code,
      "email",
    );
    setBusy(false);
    if (e) setError(t(authErrorKey(e)));
    else router.push("/cidade");
  }

  async function google() {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    setBusy(true);
    const { error: e } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    setBusy(false);
    if (e) setError(t(authErrorKey(e)));
  }

  const online = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-gradient-to-b from-sky-400 via-sky-200 to-[var(--background)]">
      {/* Nuvens e colinas: só decoração */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute top-16 left-[8%] h-10 w-32 rounded-full bg-white/70 blur-[1px]" />
        <div className="absolute top-28 left-[18%] h-8 w-20 rounded-full bg-white/60" />
        <div className="absolute top-10 right-[12%] h-12 w-40 rounded-full bg-white/70" />
        <div className="absolute -bottom-40 -left-24 h-96 w-[60rem] rounded-[50%] bg-emerald-400/40" />
        <div className="absolute -right-32 -bottom-48 h-96 w-[50rem] rounded-[50%] bg-emerald-500/30" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-5">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-extrabold text-emerald-900"
        >
          <OwlIcon size={40} />
          {GAME_NAME}
        </Link>
        <Link
          href="/demo"
          className="hidden rounded-2xl bg-white/80 px-4 py-2 text-sm font-bold text-emerald-800 shadow backdrop-blur hover:bg-white sm:block"
        >
          {t("login.demo")}
        </Link>
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 py-10 md:grid-cols-[1fr_420px] md:py-16">
        <div className="flex flex-col gap-6">
          <h1 className="text-4xl leading-tight font-black tracking-tight text-gray-900 sm:text-5xl">
            {t("login.title")}
          </h1>
          <p className="max-w-xl text-lg text-gray-700">{t("login.sub")}</p>
          <ul className="flex flex-col gap-2">
            {PERKS.map((p) => (
              <li
                key={p.key}
                className="flex w-fit items-center gap-3 rounded-2xl bg-white/75 px-4 py-2 font-bold text-gray-800 shadow-sm backdrop-blur"
              >
                <span aria-hidden className="text-2xl">
                  {p.icon}
                </span>
                {t(p.key)}
              </li>
            ))}
          </ul>
          <div className="relative mt-2 hidden h-80 md:block">
            <Shot
              src="/landing/harvest.jpg"
              className="absolute top-0 left-0 w-36 -rotate-6"
            />
            <Shot
              src="/landing/city.jpg"
              className="absolute top-6 left-32 w-36 rotate-3"
            />
            <Shot
              src="/landing/diversify.jpg"
              className="absolute top-0 left-64 w-36 rotate-[8deg]"
            />
          </div>
        </div>

        <section
          aria-labelledby="login-t"
          className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-black/5 sm:p-8"
        >
          <h2 id="login-t" className="text-2xl font-extrabold text-gray-900">
            {sent ? t("login.sentTitle") : t("login.card.title")}
          </h2>

          {!online ? (
            <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">
              {t("login.offline")}
            </p>
          ) : sent ? (
            <>
              <p className="text-gray-600">
                {t("account.sent", { email: email.trim() })}
              </p>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder={t("account.code.label")}
                aria-label={t("account.code.label")}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={INPUT}
              />
              <button
                type="button"
                disabled={code.trim().length < 6 || busy}
                className={PRIMARY}
                onClick={() => void verify()}
              >
                {t("account.code.verify")}
              </button>
            </>
          ) : (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (valid && !busy) void send();
              }}
            >
              {googleEnabled() && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void google()}
                    className="w-full rounded-2xl border-2 border-gray-200 bg-white px-6 py-3 font-bold text-gray-800 hover:bg-gray-50"
                  >
                    {t("account.google")}
                  </button>
                  <p className="text-center text-sm text-gray-500">
                    {t("login.or")}
                  </p>
                </>
              )}
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={t("account.email")}
                aria-label={t("account.email")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT}
              />
              <button
                type="submit"
                disabled={!valid || busy}
                className={PRIMARY}
              >
                {t("account.sendLink")}
              </button>
            </form>
          )}

          {error && (
            <p role="alert" className="rounded-2xl bg-red-50 p-3 text-red-700">
              {error}
            </p>
          )}

          <Link
            href="/cidade"
            className="text-center text-sm font-bold text-emerald-700 underline"
          >
            {t("login.continueHere")}
          </Link>

          <div className="mt-2 flex flex-col gap-2 border-t border-gray-100 pt-4 text-center">
            <p className="text-sm text-gray-600">{t("login.noCity")}</p>
            <Link
              href="/comecar"
              className="rounded-2xl bg-emerald-50 px-6 py-3 font-extrabold text-emerald-700 hover:bg-emerald-100"
            >
              {t("login.create")}
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

function Shot({ src, className }: { src: string; className: string }) {
  return (
    <div
      className={`overflow-hidden rounded-[1.4rem] border-4 border-gray-900 bg-gray-900 shadow-2xl ${className}`}
    >
      <Image
        src={src}
        alt=""
        width={780}
        height={1522}
        sizes="144px"
        className="h-auto w-full"
      />
    </div>
  );
}
