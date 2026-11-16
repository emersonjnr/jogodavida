"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import type { PlacedBuilding } from "@/lib/city/types";
import { t } from "@/lib/i18n";
import {
  NeighborhoodError,
  type Challenge,
  type ChatMessage,
  type Neighborhood,
  type NeighborhoodRepository,
  type ReportReason,
} from "@/lib/social/neighborhood";
import { BOARDS, rank, type Board } from "@/lib/social/rankings";
import type { PublicProfile, SocialRepository } from "@/lib/social/repository";
import type { MessageKey } from "@/locales/pt-BR";
import { moderate } from "@/supabase/functions/_shared/moderation.ts";

import { AvatarView } from "../game/AvatarView";
import { useGameSession } from "../game/useGameSession";
import { ReadOnlyCity } from "./ReadOnlyCity";

// Vizinhança (Fase 5): grupo de até 30 pessoas com desafio coletivo do mês,
// praça comum, rankings justos (sem R$) e chat moderado.

const CARD = "flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm";
const BTN =
  "rounded-xl px-4 py-2 text-sm font-bold shadow-sm active:translate-y-px disabled:opacity-40";
const INPUT = "min-w-0 rounded-xl border-2 border-gray-200 px-3 py-2 text-base";

const errorText = (e: unknown) =>
  t(
    (e instanceof NeighborhoodError
      ? `hood.error.${e.code}`
      : "hood.error.unknown") as MessageKey,
  );

export function NeighborhoodScreen() {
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
        <h1 className="text-2xl font-extrabold">{t("hood.title")}</h1>
        <Link
          href="/cidade"
          className="text-sm font-bold text-emerald-700 underline"
        >
          {t("account.backToCity")}
        </Link>
      </header>
      {session.neighborhood && session.social ? (
        <Hood repo={session.neighborhood} social={session.social} />
      ) : (
        <p className="rounded-2xl bg-white p-4 text-sm shadow-sm">
          {t("friends.offline")}
        </p>
      )}
    </main>
  );
}

function Hood({
  repo,
  social,
}: {
  repo: NeighborhoodRepository;
  social: SocialRepository;
}) {
  const [hood, setHood] = useState<Neighborhood | null | undefined>(undefined);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    repo
      .mine()
      .then((h) => !cancelled && setHood(h))
      .catch((e: unknown) => {
        console.error("hood:", e);
        if (!cancelled) setHood(null);
      });
    return () => {
      cancelled = true;
    };
  }, [repo, version]);

  if (hood === undefined)
    return <p className="text-sm text-gray-500">{t("city.loading")}</p>;
  if (hood === null)
    return <JoinOrCreate repo={repo} onDone={() => setVersion((v) => v + 1)} />;
  return (
    <Inside
      key={hood.id}
      hood={hood}
      repo={repo}
      social={social}
      onLeft={() => setVersion((v) => v + 1)}
    />
  );
}

// ---------------------------------------------------------------------------

function JoinOrCreate({
  repo,
  onDone,
}: {
  repo: NeighborhoodRepository;
  onDone: () => void;
}) {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("codigo") ?? "");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className="rounded-2xl bg-sky-50 p-4 text-sm text-sky-950">
        {t("hood.intro")}
      </p>
      <section className={CARD}>
        <h2 className="font-bold">{t("hood.join")}</h2>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => repo.join(code));
          }}
        >
          <input
            aria-label={t("hood.codeLabel")}
            placeholder={t("hood.codeLabel")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={20}
            className={`${INPUT} flex-1 font-mono uppercase`}
          />
          <button
            type="submit"
            disabled={busy || code.trim().length < 6}
            className={`${BTN} bg-sky-600 text-white`}
          >
            {t("hood.joinButton")}
          </button>
        </form>
      </section>
      <section className={CARD}>
        <h2 className="font-bold">{t("hood.create")}</h2>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => repo.create(name));
          }}
        >
          <input
            aria-label={t("hood.nameLabel")}
            placeholder={t("hood.nameLabel")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            className={`${INPUT} flex-1`}
          />
          <button
            type="submit"
            disabled={busy || name.trim().length < 3}
            className={`${BTN} bg-emerald-600 text-white`}
          >
            {t("hood.createButton")}
          </button>
        </form>
      </section>
      {error && (
        <p
          role="status"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------

function monthName(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, 15)).toLocaleDateString(
    "pt-BR",
    { month: "long", timeZone: "UTC" },
  );
}

/** Praça comum: um chafariz no centro e um monumento por desafio cumprido. */
function squareLayout(monuments: number): PlacedBuilding[] {
  const spots = [
    [7, 9],
    [12, 9],
    [9, 7],
    [9, 12],
    [7, 7],
    [12, 12],
    [7, 12],
    [12, 7],
    [6, 10],
    [13, 10],
    [10, 6],
    [10, 13],
  ] as const;
  return [
    { id: "square", type: "plaza", x: 9, y: 9, level: 1 },
    ...spots.slice(0, monuments).map(([x, y], i) => ({
      id: `monument-${i}`,
      type: "statue",
      x,
      y,
      level: 1,
    })),
  ];
}

function Inside({
  hood,
  repo,
  social,
  onLeft,
}: {
  hood: Neighborhood;
  repo: NeighborhoodRepository;
  social: SocialRepository;
  onLeft: () => void;
}) {
  const [members, setMembers] = useState<PublicProfile[]>([]);
  const [memberCount, setMemberCount] = useState(0);
  const [friends, setFriends] = useState<PublicProfile[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [copied, setCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      repo.members(),
      repo.challenges(),
      social.friends(),
      social.mine(),
    ])
      .then(([m, c, f, me]) => {
        if (cancelled) return;
        setMembers(m.profiles);
        setMemberCount(m.count);
        setChallenges(c);
        setFriends(me ? [me, ...f.profiles] : f.profiles);
      })
      .catch((e: unknown) => console.error("hood: load", e));
    return () => {
      cancelled = true;
    };
  }, [repo, social]);

  const current = challenges.at(-1);
  const monuments = challenges.filter((c) => c.done).length;
  const square = useMemo(() => squareLayout(monuments), [monuments]);
  const link =
    typeof window !== "undefined"
      ? `${window.location.origin}/vizinhanca?codigo=${hood.inviteCode}`
      : "";

  return (
    <>
      <section className={CARD} data-testid="hood-card">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold">{hood.name}</h2>
            <p className="text-xs text-gray-600">
              {t("hood.members", { count: memberCount })}
            </p>
          </div>
          <span className="rounded-xl bg-emerald-50 px-3 py-1 font-mono text-sm font-black tracking-widest text-emerald-800">
            {hood.inviteCode}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`${BTN} bg-emerald-600 text-white`}
            onClick={() => {
              void navigator.clipboard
                ?.writeText(link)
                .then(() => setCopied(true))
                .catch(() => setCopied(false));
            }}
          >
            {copied ? t("friends.copied") : t("hood.copyLink")}
          </button>
          {confirmLeave ? (
            <button
              type="button"
              className={`${BTN} bg-red-600 text-white`}
              onClick={() =>
                void repo
                  .leave()
                  .then(onLeft)
                  .catch((e: unknown) => console.error("hood: leave", e))
              }
            >
              {t("hood.confirmLeave")}
            </button>
          ) : (
            <button
              type="button"
              className="text-xs text-gray-500 underline"
              onClick={() => setConfirmLeave(true)}
            >
              {t("hood.leave")}
            </button>
          )}
        </div>
        <ul className="flex flex-wrap gap-2">
          {members.map((m) => (
            <li
              key={m.userId}
              className="flex items-center gap-1 rounded-full bg-gray-50 py-0.5 pr-2 pl-0.5 text-xs font-bold"
            >
              <AvatarView avatar={m.avatar} size={24} />
              {m.username}
            </li>
          ))}
        </ul>
      </section>

      {current && (
        <section className={CARD} data-testid="hood-challenge">
          <h2 className="font-bold">
            {t("hood.challenge", {
              goal: current.goal,
              month: monthName(current.month),
            })}
          </h2>
          <div className="h-4 overflow-hidden rounded-full bg-amber-100">
            <div
              className="h-full rounded-full bg-amber-500 transition-all"
              style={{
                width: `${Math.min(100, (current.contributions / current.goal) * 100)}%`,
              }}
            />
          </div>
          <p className="text-sm">
            {current.done
              ? t("hood.challenge.done")
              : t("hood.challenge.progress", {
                  count: current.contributions,
                  goal: current.goal,
                })}
          </p>
          <div className="relative h-56 overflow-hidden rounded-2xl bg-sky-400">
            <ReadOnlyCity buildings={square} />
          </div>
          <p className="text-xs text-gray-600">
            {t("hood.square", { count: monuments })}
          </p>
        </section>
      )}

      <Rankings neighbors={members} friends={friends} me={repo.userId} />
      <Chat hood={hood} repo={repo} members={members} />
    </>
  );
}

// ---------------------------------------------------------------------------

const BOARD_KEYS: Record<Board, MessageKey> = {
  streak: "hood.board.streak",
  diversification: "hood.board.diversification",
  season: "hood.board.season",
  knowledge: "hood.board.knowledge",
};
const SCORE_KEYS: Record<Board, MessageKey> = {
  streak: "hood.score.streak",
  diversification: "hood.score.diversification",
  season: "hood.score.season",
  knowledge: "hood.score.knowledge",
};

function Rankings({
  neighbors,
  friends,
  me,
}: {
  neighbors: PublicProfile[];
  friends: PublicProfile[];
  me: string;
}) {
  const [board, setBoard] = useState<Board>("streak");
  const [scope, setScope] = useState<"hood" | "friends">("hood");
  const entries = rank(board, scope === "hood" ? neighbors : friends);
  return (
    <section className={CARD} data-testid="rankings">
      <h2 className="font-bold">{t("hood.rankings")}</h2>
      <div className="flex flex-wrap gap-1" role="tablist">
        {BOARDS.map((b) => (
          <button
            key={b}
            type="button"
            role="tab"
            aria-selected={board === b}
            onClick={() => setBoard(b)}
            className={`rounded-full px-3 py-1 text-xs font-bold ${board === b ? "bg-violet-600 text-white" : "bg-violet-50 text-violet-900"}`}
          >
            {t(BOARD_KEYS[b])}
          </button>
        ))}
      </div>
      <div className="flex gap-1 text-xs">
        {(["hood", "friends"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={scope === s}
            onClick={() => setScope(s)}
            className={`rounded-lg px-2 py-1 font-semibold ${scope === s ? "bg-gray-800 text-white" : "bg-gray-100"}`}
          >
            {t(s === "hood" ? "hood.scope.hood" : "hood.scope.friends")}
          </button>
        ))}
      </div>
      <ol className="flex flex-col gap-1">
        {entries.map((e) => (
          <li
            key={e.profile.userId}
            className={`flex items-center gap-2 rounded-xl p-1.5 text-sm ${e.profile.userId === me ? "bg-amber-50 font-bold" : ""}`}
          >
            <span className="w-6 text-center font-black text-violet-700">
              {e.rank}
            </span>
            <AvatarView avatar={e.profile.avatar} size={28} />
            <span className="flex-1 truncate">{e.profile.username}</span>
            <span className="text-xs text-gray-700 tabular-nums">
              {t(SCORE_KEYS[board], { score: e.score })}
            </span>
          </li>
        ))}
        {entries.length === 0 && (
          <li className="text-sm text-gray-500">{t("hood.rankings.empty")}</li>
        )}
      </ol>
      <p className="text-xs text-gray-500">{t("hood.rankings.fair")}</p>
    </section>
  );
}

// ---------------------------------------------------------------------------

const REASONS: ReportReason[] = ["promotion", "offensive", "spam", "other"];

function Chat({
  hood,
  repo,
  members,
}: {
  hood: Neighborhood;
  repo: NeighborhoodRepository;
  members: PublicProfile[];
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reported, setReported] = useState<Set<number>>(new Set());
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const names = useMemo(
    () => new Map(members.map((m) => [m.userId, m.username])),
    [members],
  );

  useEffect(() => {
    let cancelled = false;
    const add = (m: ChatMessage) =>
      setMessages((prev) =>
        prev.some((x) => x.id === m.id) ? prev : [...prev, m].slice(-100),
      );
    Promise.all([repo.messages(), repo.myReports()])
      .then(([list, mine]) => {
        if (cancelled) return;
        setMessages(list);
        setReported(mine);
      })
      .catch((e: unknown) => console.error("chat: load", e));
    const stop = repo.subscribe(hood.id, add);
    return () => {
      cancelled = true;
      stop();
    };
  }, [repo, hood.id]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  // Aviso ANTES de enviar (o banco confere de novo de qualquer jeito).
  const check = text.trim() ? moderate(text) : { ok: true as const };
  const warning = check.ok
    ? null
    : t(`hood.error.message_${check.reason}` as MessageKey);

  async function send() {
    setSending(true);
    setError(null);
    try {
      const sent = await repo.send(hood.id, text);
      setMessages((prev) =>
        prev.some((x) => x.id === sent.id) ? prev : [...prev, sent],
      );
      setText("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSending(false);
    }
  }

  async function report(id: number, reason: ReportReason) {
    try {
      await repo.report(id, reason);
      setReported((prev) => new Set(prev).add(id));
    } catch (e) {
      console.error("chat: report", e);
    } finally {
      setReporting(null);
    }
  }

  return (
    <section className={CARD} data-testid="hood-chat">
      <h2 className="font-bold">{t("hood.chat")}</h2>
      <p className="rounded-xl bg-amber-50 p-2 text-xs text-amber-950">
        {t("hood.chat.rules")}
      </p>
      <ol
        ref={listRef}
        className="flex max-h-80 flex-col gap-2 overflow-y-auto"
        data-testid="chat-messages"
      >
        {messages.length === 0 && (
          <li className="text-sm text-gray-500">{t("hood.chat.empty")}</li>
        )}
        {messages.map((m) => {
          const mine = m.userId === repo.userId;
          return (
            <li
              key={m.id}
              className={`flex max-w-[85%] flex-col rounded-2xl px-3 py-2 text-sm ${mine ? "self-end bg-emerald-100" : "self-start bg-gray-100"} ${m.hidden ? "opacity-50" : ""}`}
            >
              <span className="text-[11px] font-bold text-gray-600">
                {mine
                  ? t("hood.chat.me")
                  : (names.get(m.userId) ?? t("hood.chat.former"))}
                {" · "}
                {new Date(m.createdAt).toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <span className="break-words whitespace-pre-wrap">{m.body}</span>
              {m.hidden && (
                <span className="text-[11px] text-red-700">
                  {t("hood.chat.hidden")}
                </span>
              )}
              {!mine &&
                (reported.has(m.id) ? (
                  <span className="text-[11px] text-gray-500">
                    {t("hood.chat.reported")}
                  </span>
                ) : reporting === m.id ? (
                  <span className="mt-1 flex flex-wrap gap-1">
                    {REASONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => void report(m.id, r)}
                        className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold shadow-sm"
                      >
                        {t(`hood.report.${r}` as MessageKey)}
                      </button>
                    ))}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setReporting(m.id)}
                    className="self-start text-[11px] text-gray-500 underline"
                  >
                    {t("hood.chat.report")}
                  </button>
                ))}
            </li>
          );
        })}
      </ol>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (check.ok) void send();
        }}
      >
        <input
          aria-label={t("hood.chat.placeholder")}
          placeholder={t("hood.chat.placeholder")}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          className={`${INPUT} flex-1`}
        />
        <button
          type="submit"
          disabled={sending || !text.trim() || !check.ok}
          className={`${BTN} bg-sky-600 text-white`}
        >
          {t("hood.chat.send")}
        </button>
      </form>
      {(warning ?? error) && (
        <p
          role="status"
          className="rounded-xl bg-red-50 p-2 text-sm text-red-700"
        >
          {warning ?? error}
        </p>
      )}
    </section>
  );
}
