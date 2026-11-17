"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { getLesson, gradeQuiz, LESSON_PASS, LESSONS } from "@/config/lessons";
import { t } from "@/lib/i18n";
import {
  MentorError,
  type LessonDone,
  type LessonResult,
  type MentorRepository,
} from "@/lib/mentor/repository";
import { DAILY_LIMIT, MAX_QUESTION_LENGTH } from "@/lib/mentor/rules";
import { localToday } from "@/lib/scoring/session";

import { OwlIcon } from "../game/Mentor";
import { useGameSession, type ReadySession } from "../game/useGameSession";
import { RichText } from "./RichText";
import { mentorErrorText } from "./texts";

// Tela da mentora Cora (Fase 6): conversa com IA e trilha de lições + quiz.
// As lições funcionam até sem internet/IA; o chat precisa da nuvem.

export function MentorScreen() {
  const { session, addLesson } = useGameSession();
  const params = useSearchParams();
  const slug = params.get("aula");
  const startTab: Tab | null =
    params.get("aba") === "licoes" ? "lessons" : null;
  if (session.status === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        {t("city.loading")}
      </div>
    );
  }
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6">
      {slug ? (
        <LessonView
          key={slug}
          slug={slug}
          session={session}
          onPassed={addLesson}
        />
      ) : (
        <Home session={session} startTab={startTab} />
      )}
    </div>
  );
}

function Header({ title, back }: { title: string; back: "city" | "mentor" }) {
  return (
    <header className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <OwlIcon size={44} />
        <h1 className="text-xl font-extrabold sm:text-2xl">{title}</h1>
      </div>
      <Link
        href={back === "city" ? "/cidade" : "/mentor?aba=licoes"}
        className="text-sm font-bold text-emerald-700 underline"
      >
        {back === "city" ? t("account.backToCity") : t("mentor.lesson.back")}
      </Link>
    </header>
  );
}

type Tab = "chat" | "lessons";

function Home({
  session,
  startTab,
}: {
  session: ReadySession;
  startTab: Tab | null;
}) {
  const [tab, setTab] = useState<Tab>(
    startTab ?? (session.mentor ? "chat" : "lessons"),
  );
  return (
    <>
      <Header title={t("mentor.page.title")} back="city" />
      <p className="text-sm text-gray-600">{t("mentor.page.intro")}</p>
      <div className="flex gap-2" role="tablist">
        {(["chat", "lessons"] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            data-testid={`mentor-tab-${id}`}
            onClick={() => setTab(id)}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-bold shadow-sm ${
              tab === id ? "bg-amber-400 text-gray-900" : "bg-white"
            }`}
          >
            {id === "chat"
              ? t("mentor.tab.chat")
              : t("mentor.tab.lessons", {
                  done: session.lessons.length,
                  total: LESSONS.length,
                })}
          </button>
        ))}
      </div>
      {tab === "chat" ? (
        session.mentor ? (
          <Chat mentor={session.mentor} />
        ) : (
          <p className="rounded-2xl bg-white p-4 text-sm shadow-sm">
            {t("mentor.ai.offline")}
          </p>
        )
      ) : (
        <LessonList done={session.lessons} />
      )}
    </>
  );
}

// ------------------------------------------------------------------ chat

interface Bubble {
  key: string;
  role: "user" | "assistant" | "error";
  text: string;
}

function Chat({ mentor }: { mentor: MentorRepository }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [used, setUsed] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const counter = useRef(0);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([mentor.history(), mentor.usedToday()])
      .then(([history, count]) => {
        if (cancelled) return;
        setBubbles(
          history.map((m) => ({
            key: `h${m.id}`,
            role: m.role,
            text: m.content,
          })),
        );
        setUsed(count);
      })
      .catch((e: unknown) => console.error("mentor: history", e));
    return () => {
      cancelled = true;
    };
  }, [mentor]);

  useEffect(() => {
    bottom.current?.scrollIntoView?.({ block: "nearest" });
  }, [bubbles]);

  async function send(question: string) {
    const text = question.trim();
    if (!text || sending) return;
    setSending(true);
    setDraft("");
    const stamp = ++counter.current;
    setBubbles((b) => [...b, { key: `u${stamp}`, role: "user", text }]);
    try {
      const res = await mentor.ask(text);
      setUsed(res.used);
      setBubbles((b) => [
        ...b,
        { key: `a${stamp}`, role: "assistant", text: res.answer },
      ]);
    } catch (e) {
      const code = e instanceof MentorError ? e.code : "unknown";
      if (code === "limit") setUsed(DAILY_LIMIT);
      setBubbles((b) => [
        ...b,
        { key: `e${stamp}`, role: "error", text: mentorErrorText(code) },
      ]);
    } finally {
      setSending(false);
    }
  }

  const left = used === null ? null : Math.max(0, DAILY_LIMIT - used);
  const suggestions = [
    t("mentor.ai.suggest.1"),
    t("mentor.ai.suggest.2"),
    t("mentor.ai.suggest.3"),
  ];

  return (
    <section className="flex flex-col gap-3" data-testid="mentor-chat">
      <div className="flex max-h-[55vh] min-h-48 flex-col gap-2 overflow-y-auto rounded-2xl bg-white p-3 shadow-sm">
        {bubbles.length === 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-gray-600">{t("mentor.ai.empty")}</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {bubbles.map((b) => (
          <div
            key={b.key}
            data-testid={b.role === "assistant" ? "mentor-answer" : undefined}
            className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
              b.role === "user"
                ? "self-end rounded-br-sm bg-emerald-600 text-white"
                : b.role === "error"
                  ? "self-start bg-red-50 text-red-800"
                  : "self-start rounded-bl-sm border border-amber-200 bg-amber-50 text-gray-800"
            }`}
          >
            {b.role === "assistant" ? <RichText text={b.text} /> : b.text}
          </div>
        ))}
        {sending && (
          <div className="self-start text-xs text-gray-500">
            {t("mentor.ai.thinking")}
          </div>
        )}
        <div ref={bottom} />
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={MAX_QUESTION_LENGTH}
          placeholder={t("mentor.ai.placeholder")}
          aria-label={t("mentor.ai.placeholder")}
          data-testid="mentor-input"
          disabled={left === 0}
          className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm"
        />
        <button
          type="submit"
          data-testid="mentor-send"
          disabled={sending || !draft.trim() || left === 0}
          className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold shadow-sm disabled:opacity-50"
        >
          {t("mentor.ai.send")}
        </button>
      </form>
      <p className="text-xs text-gray-500" data-testid="mentor-usage">
        {left === null
          ? t("mentor.ai.disclaimer")
          : `${t("mentor.ai.left", { left, limit: DAILY_LIMIT })} ${t("mentor.ai.disclaimer")}`}
      </p>
    </section>
  );
}

// ------------------------------------------------------------------ lições

function LessonList({ done }: { done: readonly LessonDone[] }) {
  const doneSet = new Set(done.map((l) => l.slug));
  return (
    <ol className="flex flex-col gap-2" data-testid="lessons-list">
      {LESSONS.map((lesson, i) => {
        const ok = doneSet.has(lesson.slug);
        return (
          <li key={lesson.slug}>
            <Link
              href={`/mentor?aula=${lesson.slug}`}
              data-testid={`lesson-card-${lesson.slug}`}
              data-done={ok}
              className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm hover:bg-amber-50"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                  ok
                    ? "bg-emerald-500 text-white"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {ok ? "✓" : i + 1}
              </span>
              <span className="flex flex-col">
                <span className="font-bold">{lesson.title}</span>
                <span className="text-xs text-gray-600">{lesson.summary}</span>
              </span>
            </Link>
          </li>
        );
      })}
      <li className="text-center text-xs text-gray-500">
        {t("mentor.lesson.xp")}
      </li>
    </ol>
  );
}

function LessonView({
  slug,
  session,
  onPassed,
}: {
  slug: string;
  session: ReadySession;
  onPassed: (lesson: LessonDone) => void;
}) {
  const lesson = getLesson(slug);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    (lesson?.quiz ?? []).map(() => null),
  );
  const [result, setResult] = useState<LessonResult | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  // lida só na abertura: depois de passar, a lista muda e a mensagem não
  const [already] = useState(() =>
    session.lessons.some((l) => l.slug === slug),
  );

  if (!lesson) {
    return (
      <>
        <Header title={t("mentor.page.title")} back="mentor" />
        <p className="rounded-2xl bg-white p-4 text-sm shadow-sm">
          {t("mentor.lesson.notFound")}
        </p>
      </>
    );
  }

  async function submit() {
    if (!lesson || answers.some((a) => a === null)) return;
    const picked = answers.map((a) => a ?? -1);
    setSending(true);
    setError(false);
    try {
      // Na nuvem quem corrige é o servidor (é ele que dá o XP).
      // Offline, corrigimos aqui só para o jogador aprender.
      const res: LessonResult = session.mentor
        ? await session.mentor.submitLesson(lesson.slug, picked)
        : (() => {
            const score = gradeQuiz(lesson, picked);
            return {
              score,
              total: lesson.quiz.length,
              passed: score >= LESSON_PASS,
              answers: lesson.quiz.map((q) => q.answer),
            };
          })();
      setResult(res);
      if (res.passed && session.mentor)
        onPassed({ slug: lesson.slug, date: localToday(), score: res.score });
    } catch (e) {
      console.error("mentor: lesson", e);
      setError(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Header title={lesson.title} back="mentor" />
      <article className="flex flex-col gap-3 rounded-2xl bg-white p-4 text-sm leading-relaxed shadow-sm">
        {lesson.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <p className="text-xs text-gray-500">{t("mentor.ai.disclaimer")}</p>
      </article>

      <section className="flex flex-col gap-3" data-testid="lesson-quiz">
        <h2 className="text-lg font-extrabold">
          {t("mentor.lesson.quiz", {
            pass: LESSON_PASS,
            total: lesson.quiz.length,
          })}
        </h2>
        {lesson.quiz.map((q, qi) => {
          const right = result?.answers[qi];
          return (
            <div
              key={q.question}
              role="radiogroup"
              aria-labelledby={`q${qi}-title`}
              className="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm"
            >
              <p id={`q${qi}-title`} className="mb-1 px-1 text-sm font-bold">
                {qi + 1}. {q.question}
              </p>
              {q.options.map((option, oi) => {
                const chosen = answers[qi] === oi;
                const style =
                  result === null
                    ? chosen
                      ? "border-amber-400 bg-amber-50"
                      : "border-gray-200"
                    : oi === right
                      ? "border-emerald-500 bg-emerald-50"
                      : chosen
                        ? "border-red-400 bg-red-50"
                        : "border-gray-200 opacity-70";
                return (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm ${style}`}
                  >
                    <input
                      type="radio"
                      name={`q${qi}`}
                      checked={chosen}
                      disabled={result !== null}
                      onChange={() =>
                        setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))
                      }
                    />
                    {option}
                  </label>
                );
              })}
              {result !== null && (
                <p className="text-xs text-gray-700">💡 {q.why}</p>
              )}
            </div>
          );
        })}

        {result === null ? (
          <button
            type="button"
            data-testid="quiz-submit"
            disabled={sending || answers.some((a) => a === null)}
            onClick={() => void submit()}
            className="rounded-xl bg-amber-400 px-4 py-3 font-bold shadow-sm disabled:opacity-50"
          >
            {sending ? t("mentor.ai.thinking") : t("mentor.lesson.submit")}
          </button>
        ) : (
          <div
            className={`flex flex-col gap-2 rounded-2xl p-4 text-sm shadow-sm ${
              result.passed ? "bg-emerald-50" : "bg-amber-50"
            }`}
            data-testid="quiz-result"
            data-passed={result.passed}
          >
            <p className="font-bold">
              {t("mentor.lesson.score", {
                score: result.score,
                total: result.total,
              })}{" "}
              {result.passed
                ? already || !session.mentor
                  ? t("mentor.lesson.passedAgain")
                  : t("mentor.lesson.passed")
                : t("mentor.lesson.failed")}
            </p>
            {!session.mentor && (
              <p className="text-xs text-gray-600">
                {t("mentor.lesson.offline")}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {!result.passed && (
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setAnswers(lesson.quiz.map(() => null));
                  }}
                  className="rounded-lg bg-white px-3 py-1 text-xs font-bold shadow-sm"
                >
                  {t("mentor.lesson.retry")}
                </button>
              )}
              <Link
                href="/mentor?aba=licoes"
                className="rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold shadow-sm"
              >
                {t("mentor.lesson.back")}
              </Link>
            </div>
          </div>
        )}
        {error && (
          <p className="text-sm text-red-700">{t("mentor.lesson.error")}</p>
        )}
      </section>
    </>
  );
}
