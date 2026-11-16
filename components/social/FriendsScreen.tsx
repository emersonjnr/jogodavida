"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { getCareer } from "@/config/careers";
import { t } from "@/lib/i18n";
import { localToday } from "@/lib/scoring/session";
import {
  SocialError,
  type PublicProfile,
  type SocialRepository,
} from "@/lib/social/repository";
import type { MessageKey } from "@/locales/pt-BR";

import { AvatarView } from "../game/AvatarView";
import { useGameSession } from "../game/useGameSession";

// Amigos (Fase 5): o seu código de convite, adicionar amigos pelo código e a
// lista de cidades que você pode visitar. Nada aqui mostra valores em R$.

const CARD = "flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm";
const BTN =
  "rounded-xl px-4 py-2 text-sm font-bold shadow-sm active:translate-y-px disabled:opacity-40";

const ERROR_KEYS: Record<string, MessageKey> = {
  invalid_code: "friends.error.invalid_code",
  own_code: "friends.error.own_code",
  too_many_friends: "friends.error.too_many_friends",
};

export function FriendsScreen() {
  const { session } = useGameSession();
  if (session.status === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        {t("city.loading")}
      </div>
    );
  }
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">{t("friends.title")}</h1>
        <Link
          href="/cidade"
          className="text-sm font-bold text-emerald-700 underline"
        >
          {t("account.backToCity")}
        </Link>
      </header>
      {session.social ? (
        <Friends social={session.social} />
      ) : (
        <p className="rounded-2xl bg-white p-4 text-sm shadow-sm">
          {t("friends.offline")}
        </p>
      )}
    </main>
  );
}

function Friends({ social }: { social: SocialRepository }) {
  const params = useSearchParams();
  const [code, setCode] = useState<string | null>(null);
  const [input, setInput] = useState(params.get("codigo") ?? "");
  const [friends, setFriends] = useState<PublicProfile[] | null>(null);
  const [waiting, setWaiting] = useState(0);
  const [likes, setLikes] = useState<{ total: number; today: number } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  // Muda a cada amizade feita/desfeita, para recarregar a lista.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    social
      .myFriendCode()
      .then((c) => !cancelled && setCode(c))
      .catch((e: unknown) => console.error("friends: code", e));
    Promise.all([social.friends(), social.likesReceived(localToday())])
      .then(([list, received]) => {
        if (cancelled) return;
        setFriends(list.profiles);
        setWaiting(list.ids.length - list.profiles.length);
        setLikes(received);
      })
      .catch((e: unknown) => {
        console.error("friends: load", e);
        if (!cancelled) setFriends([]);
      });
    return () => {
      cancelled = true;
    };
  }, [social, version]);

  const link =
    code && typeof window !== "undefined"
      ? `${window.location.origin}/amigos?codigo=${code}`
      : "";

  async function add() {
    setBusy(true);
    setMessage(null);
    try {
      await social.addFriend(input);
      setInput("");
      setMessage({ ok: true, text: t("friends.added") });
      setVersion((v) => v + 1);
    } catch (e) {
      const key = e instanceof SocialError ? ERROR_KEYS[e.code] : undefined;
      setMessage({ ok: false, text: t(key ?? "friends.error.unknown") });
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    try {
      await social.removeFriend(id);
      setConfirmRemove(null);
      setVersion((v) => v + 1);
    } catch (e) {
      console.error("friends: remove", e);
      setMessage({ ok: false, text: t("friends.error.unknown") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className={CARD} data-testid="friend-code">
        <h2 className="font-bold">{t("friends.myCode")}</h2>
        <p className="font-mono text-2xl font-black tracking-widest text-emerald-800">
          {code ?? "…"}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!code}
            className={`${BTN} bg-emerald-600 text-white`}
            onClick={() => {
              void navigator.clipboard
                ?.writeText(link)
                .then(() => setCopied(true))
                .catch(() => setCopied(false));
            }}
          >
            {copied ? t("friends.copied") : t("friends.copyLink")}
          </button>
        </div>
        <p className="text-xs text-gray-600">{t("friends.codeHint")}</p>
        {likes && (
          <p className="text-sm" data-testid="likes-received">
            💚 {t("friends.likes", { total: likes.total, today: likes.today })}
          </p>
        )}
      </section>

      <section className={CARD}>
        <h2 className="font-bold">{t("friends.add")}</h2>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
            {t("friends.codeLabel")}
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={20}
              autoCapitalize="characters"
              className="rounded-xl border-2 border-gray-200 px-3 py-2 font-mono text-base uppercase"
            />
          </label>
          <button
            type="submit"
            disabled={busy || input.trim().length < 6}
            className={`${BTN} self-end bg-sky-600 text-white`}
          >
            {t("friends.addButton")}
          </button>
        </form>
        {message && (
          <p
            role="status"
            className={`rounded-xl p-2 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}
          >
            {message.text}
          </p>
        )}
      </section>

      <section className={CARD}>
        <h2 className="font-bold">
          {t("friends.list", { count: friends?.length ?? 0 })}
        </h2>
        {friends === null && (
          <p className="text-sm text-gray-500">{t("city.loading")}</p>
        )}
        {friends?.length === 0 && waiting === 0 && (
          <p className="text-sm text-gray-600">{t("friends.empty")}</p>
        )}
        <ul className="flex flex-col gap-2" data-testid="friends">
          {friends?.map((f) => {
            const career = getCareer(f.mainCareer);
            return (
              <li
                key={f.userId}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-100 p-2"
              >
                <span className="rounded-full bg-sky-100">
                  <AvatarView avatar={f.avatar} size={44} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-bold">{f.username}</span>
                  <span className="text-xs text-gray-600">
                    {t("friends.summary", {
                      level: f.level,
                      career: career ? t(career.nameKey) : "—",
                      sectors: f.sectors.length,
                    })}
                  </span>
                </span>
                <Link
                  href={`/visitar?id=${f.userId}`}
                  className={`${BTN} bg-amber-400 text-amber-950`}
                >
                  {t("friends.visit")}
                </Link>
                {confirmRemove === f.userId ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void remove(f.userId)}
                    className={`${BTN} bg-red-600 text-white`}
                  >
                    {t("friends.confirmRemove")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRemove(f.userId)}
                    className="text-xs text-gray-500 underline"
                  >
                    {t("friends.remove")}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {waiting > 0 && (
          <p className="text-xs text-gray-500">
            {t("friends.waiting", { count: waiting })}
          </p>
        )}
      </section>

      <p className="rounded-2xl bg-emerald-50 p-3 text-xs text-emerald-950">
        {t("friends.privacy")}
      </p>
    </>
  );
}
