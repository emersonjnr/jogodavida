"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { getCareer } from "@/config/careers";
import {
  authErrorKey,
  continueWithGoogle,
  EMAIL_PATTERN,
  googleEnabled,
  saveProgressWithEmail,
  signInWithEmail,
  verifyEmailCode,
} from "@/lib/auth/account";
import { t } from "@/lib/i18n";
import { PROFILE_STORAGE_KEY } from "@/lib/profile/repository";
import type { Profile } from "@/lib/profile/types";

import { AvatarView } from "../game/AvatarView";
import { useGameSession, type ReadySession } from "../game/useGameSession";

export function AccountScreen() {
  const { session, reload, setProfile } = useGameSession();
  if (session.status === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        {t("city.loading")}
      </div>
    );
  }
  return <Account session={session} reload={reload} onProfile={setProfile} />;
}

const CARD = "flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm";
const BTN =
  "rounded-xl px-4 py-2 text-sm font-bold shadow-sm active:translate-y-px disabled:opacity-40";

function Account({
  session,
  reload,
  onProfile,
}: {
  session: ReadySession;
  reload: () => Promise<void>;
  onProfile: (profile: Profile) => void;
}) {
  const router = useRouter();
  const { account, profile, supabase } = session;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [confirmText, setConfirmText] = useState("");

  async function run(
    action: () => Promise<{ error: unknown } | void>,
    success?: string,
  ) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await action();
      const error = result && "error" in result ? result.error : null;
      if (error) {
        console.error("account:", error);
        setMessage({ text: t(authErrorKey(error as Error)), error: true });
        return false;
      }
      if (success) setMessage({ text: success });
      return true;
    } catch (e) {
      console.error("account:", e);
      setMessage({ text: t("account.error.generic"), error: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function exportData() {
    const buildings = await session.city.list();
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            account: { kind: account.kind, email: account.email },
            profile,
            buildings,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "patrimonio-city-meus-dados.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteAccount() {
    const ok = await run(async () => {
      if (supabase) {
        const { error } = await supabase.rpc("delete_my_account");
        if (error) return { error };
        await supabase.auth.signOut();
      }
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
      window.localStorage.removeItem("patrimonio-city:buildings:v1");
    });
    if (ok) router.replace("/");
  }

  const career = getCareer(profile.mainCareer);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">{t("account.title")}</h1>
        <Link
          href="/cidade"
          className="text-sm font-bold text-emerald-700 underline"
        >
          {t("account.backToCity")}
        </Link>
      </header>

      <section className={CARD}>
        <h2 className="font-bold">{t("account.profile.title")}</h2>
        <div className="flex items-center gap-3">
          <AvatarView avatar={profile.avatar} size={56} />
          <div className="flex flex-col text-sm">
            <span className="text-base font-extrabold">
              {profile.username ?? "—"}
            </span>
            {career && (
              <span className="text-gray-600">
                {t("account.profile.career", { career: t(career.nameKey) })}
              </span>
            )}
          </div>
        </div>
        <p className="text-sm text-gray-600" data-testid="account-status">
          {account.kind === "local"
            ? t("account.status.local")
            : account.kind === "anonymous"
              ? t("account.status.anonymous")
              : t("account.status.registered", { email: account.email ?? "" })}
        </p>
      </section>

      {supabase && account.kind === "anonymous" && (
        <EmailForm
          title={t("account.save.title")}
          body={t("account.save.body")}
          busy={busy}
          onSend={(email) =>
            run(
              () => saveProgressWithEmail(supabase, email),
              t("account.sent", { email }),
            )
          }
          onVerify={(email, code) =>
            run(() =>
              verifyEmailCode(supabase, email, code, "email_change"),
            ).then(async (ok) => {
              if (ok) await reload();
            })
          }
        />
      )}

      {supabase && account.kind !== "local" && googleEnabled() && (
        <button
          type="button"
          disabled={busy}
          className={`${BTN} border-2 border-gray-200 bg-white`}
          onClick={() => run(() => continueWithGoogle(supabase, account))}
        >
          {t("account.google")}
        </button>
      )}

      {supabase && (
        <EmailForm
          title={t("account.signin.title")}
          body={t("account.signin.body")}
          {...(account.kind === "anonymous"
            ? { warning: t("account.signin.warn") }
            : {})}
          busy={busy}
          onSend={(email) =>
            run(
              () => signInWithEmail(supabase, email),
              t("account.sent", { email }),
            )
          }
          onVerify={(email, code) =>
            run(() => verifyEmailCode(supabase, email, code, "email")).then(
              async (ok) => {
                if (ok) await reload();
              },
            )
          }
        />
      )}

      <section className={CARD}>
        <h2 className="font-bold">{t("account.privacy.title")}</h2>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="size-5 accent-emerald-600"
            checked={profile.privacyShowValues}
            disabled={busy}
            onChange={(e) => {
              const value = e.target.checked;
              void run(async () => {
                onProfile(
                  await session.profileRepo.update({
                    privacyShowValues: value,
                  }),
                );
              });
            }}
          />
          {t("account.privacy.showValues")}
        </label>
        <p className="text-xs text-gray-500">{t("account.privacy.hint")}</p>
      </section>

      <section className={CARD}>
        <h2 className="font-bold">{t("account.data.title")}</h2>
        <button
          type="button"
          className={`${BTN} bg-sky-100`}
          onClick={() => void exportData()}
        >
          {t("account.data.export")}
        </button>
        <p className="mt-2 text-xs text-gray-500">
          {t("account.data.deleteHint")}
        </p>
        <label className="flex flex-col gap-1 text-xs font-semibold">
          {t("account.data.confirmLabel")}
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="rounded-xl border-2 border-gray-200 px-3 py-2 text-base"
          />
        </label>
        <button
          type="button"
          className={`${BTN} bg-red-600 text-white`}
          disabled={
            busy || confirmText.trim() !== t("account.data.confirmWord")
          }
          onClick={() => void deleteAccount()}
        >
          {t("account.data.confirm")}
        </button>
      </section>

      {supabase && account.kind === "registered" && (
        <button
          type="button"
          className={`${BTN} bg-gray-200`}
          disabled={busy}
          onClick={() =>
            void run(() => supabase.auth.signOut()).then(
              (ok) => ok && router.replace("/"),
            )
          }
        >
          {t("account.signout")}
        </button>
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

function EmailForm({
  title,
  body,
  warning,
  busy,
  onSend,
  onVerify,
}: {
  title: string;
  body: string;
  warning?: string;
  busy: boolean;
  onSend: (email: string) => Promise<boolean>;
  onVerify: (email: string, code: string) => Promise<unknown>;
}) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const valid = EMAIL_PATTERN.test(email.trim());

  return (
    <section className={CARD}>
      <h2 className="font-bold">{title}</h2>
      <p className="text-sm text-gray-600">{body}</p>
      {warning && (
        <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
          {warning}
        </p>
      )}
      <div className="flex gap-2">
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={t("account.email")}
          aria-label={t("account.email")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border-2 border-gray-200 px-3 py-2 text-base"
        />
        <button
          type="button"
          disabled={!valid || busy}
          className={`${BTN} bg-emerald-600 text-white`}
          onClick={() => void onSend(email.trim()).then((ok) => setSent(ok))}
        >
          {t("account.sendLink")}
        </button>
      </div>
      {sent && (
        <div className="flex gap-2">
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder={t("account.code.label")}
            aria-label={t("account.code.label")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border-2 border-gray-200 px-3 py-2 text-base"
          />
          <button
            type="button"
            disabled={code.trim().length < 6 || busy}
            className={`${BTN} bg-gray-200`}
            onClick={() => void onVerify(email.trim(), code)}
          >
            {t("account.code.verify")}
          </button>
        </div>
      )}
    </section>
  );
}
