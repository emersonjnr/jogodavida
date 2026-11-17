// Edge Function (Deno): a mentora Cora (Fase 6, PROMPT 8).
//
// Três pedidos (campo `mode` do corpo):
// - "chat":    { question }          → resposta da IA
// - "explain": { event }             → explicação de um acontecimento do diário
// - "lesson":  { slug, answers[] }   → corrige o quiz e registra a lição
//
// IA: Groq (plano grátis, API compatível com a da OpenAI). A chave fica SÓ
// aqui no servidor (secret GROQ_API_KEY); o navegador nunca a vê.
//
// Guardrails, em camadas:
// 1. System prompt com regras rígidas (_shared/mentor.ts).
// 2. A IA recebe só dados AGREGADOS (setores, %, variação %), nunca R$.
// 3. A resposta é conferida (checkAnswer); se quebrar regra, vira a resposta
//    segura e fica marcada no log (flagged) para auditoria.
// 4. Limite diário por jogador e cache das explicações repetidas.
// 5. O log guarda pergunta e resposta sem valores em reais (redact).

import { createClient } from "npm:@supabase/supabase-js@2";

import { gradeQuiz, getLesson, LESSON_PASS } from "../_shared/lessons.ts";
import {
  checkAnswer,
  contextText,
  DAILY_LIMIT,
  explainCacheKey,
  explainPrompt,
  HISTORY_TURNS,
  MAX_QUESTION_LENGTH,
  MENTOR_SYSTEM_PROMPT,
  redact,
  mentionsTicker,
  SAFE_FALLBACK,
  SAFE_FALLBACK_ASSET,
  sanitizeEvent,
  type MentorContext,
  type SectorSummary,
} from "../_shared/mentor.ts";
import { FIXED_INCOME_MIRROR, mirrorForAsset } from "../_shared/mirror.ts";
import { BLOCKED_ROOTS, normalize } from "../_shared/moderation.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function saoPauloToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
}

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";

type Admin = ReturnType<typeof createClient>;
type ChatTurn = { role: "system" | "user" | "assistant"; content: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const token = (req.headers.get("Authorization") ?? "").replace(
    /^Bearer\s+/i,
    "",
  );
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth.user) return json({ error: "unauthorized" }, 401);
  const userId = auth.user.id;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  try {
    switch (body.mode) {
      case "lesson":
        return await lesson(admin, userId, body);
      case "chat":
        return await chat(admin, userId, body);
      case "explain":
        return await explain(admin, userId, body);
      default:
        return json({ error: "bad_request" }, 400);
    }
  } catch (e) {
    console.error("mentor:", e);
    return json({ error: "internal" }, 500);
  }
});

// ---------------------------------------------------------------- lições

async function lesson(
  admin: Admin,
  userId: string,
  body: Record<string, unknown>,
) {
  const found =
    typeof body.slug === "string" ? getLesson(body.slug) : undefined;
  const answers = Array.isArray(body.answers)
    ? body.answers.map((a) => (Number.isInteger(a) ? (a as number) : -1))
    : null;
  if (!found || !answers) return json({ error: "bad_request" }, 400);
  const score = gradeQuiz(found, answers);
  const passed = score >= LESSON_PASS;
  if (passed) {
    // guarda a melhor nota; a data é a da primeira aprovação
    const { data: previous } = await admin
      .from("lesson_completions")
      .select("score")
      .eq("user_id", userId)
      .eq("lesson_slug", found.slug)
      .maybeSingle();
    if (!previous) {
      const { error } = await admin
        .from("lesson_completions")
        .insert({ user_id: userId, lesson_slug: found.slug, score });
      if (error) throw error;
    } else if (score > previous.score) {
      await admin
        .from("lesson_completions")
        .update({ score })
        .eq("user_id", userId)
        .eq("lesson_slug", found.slug);
    }
  }
  return json({
    score,
    total: found.quiz.length,
    passed,
    // depois de responder, o jogador vê o gabarito com a explicação
    answers: found.quiz.map((q) => q.answer),
  });
}

// ---------------------------------------------------------------- limite

/** Chamadas à IA hoje (respostas do cache não contam). */
async function usedToday(admin: Admin, userId: string): Promise<number> {
  const { count, error } = await admin
    .from("mentor_messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("role", "assistant")
    .eq("cached", false)
    .gte("created_at", `${saoPauloToday()}T00:00:00-03:00`);
  if (error) throw error;
  return count ?? 0;
}

async function log(
  admin: Admin,
  rows: {
    user_id: string;
    role: "user" | "assistant";
    mode: "chat" | "explain";
    content: string;
    flagged?: boolean;
    cached?: boolean;
    model?: string | null;
  }[],
) {
  const { error } = await admin.from("mentor_messages").insert(
    // todas as linhas com as MESMAS colunas: num insert em lote, coluna
    // faltando vira null (e flagged/cached não aceitam null)
    rows.map((r) => ({
      user_id: r.user_id,
      role: r.role,
      mode: r.mode,
      content: redact(r.content).slice(0, 4000),
      flagged: r.flagged ?? false,
      cached: r.cached ?? false,
      model: r.model ?? null,
    })),
  );
  if (error) console.error("mentor: log failed", error);
}

// ---------------------------------------------------------------- IA

type AiResult =
  | { ok: true; text: string; model: string }
  | { ok: false; error: "unavailable" | "busy" };

async function askGroq(messages: ChatTurn[]): Promise<AiResult> {
  const key = Deno.env.get("GROQ_API_KEY");
  if (!key) return { ok: false, error: "unavailable" };
  const model = Deno.env.get("GROQ_MODEL") || DEFAULT_MODEL;
  const reasoning = model.startsWith("openai/gpt-oss");
  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.4,
        max_completion_tokens: 1200,
        ...(reasoning
          ? { reasoning_effort: "low", include_reasoning: false }
          : {}),
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (res.status === 429) return { ok: false, error: "busy" };
    if (!res.ok) {
      console.error(
        "mentor: groq",
        res.status,
        (await res.text()).slice(0, 300),
      );
      return { ok: false, error: "unavailable" };
    }
    const data = await res.json();
    const text = String(data?.choices?.[0]?.message?.content ?? "").trim();
    if (!text) return { ok: false, error: "unavailable" };
    return { ok: true, text, model };
  } catch (e) {
    console.error("mentor: groq failed", e);
    return { ok: false, error: "unavailable" };
  }
}

/** Confere a resposta: se quebrar uma regra, troca pela resposta segura. */
function guard(
  text: string,
  question = "",
): { text: string; flagged: boolean } {
  if (checkAnswer(text).ok) return { text, flagged: false };
  return {
    text: mentionsTicker(question) ? SAFE_FALLBACK_ASSET : SAFE_FALLBACK,
    flagged: true,
  };
}

// ---------------------------------------------------------------- chat

async function chat(
  admin: Admin,
  userId: string,
  body: Record<string, unknown>,
) {
  const question =
    typeof body.question === "string" ? body.question.trim() : "";
  if (!question) return json({ error: "empty" }, 400);
  if (question.length > MAX_QUESTION_LENGTH)
    return json({ error: "too_long" }, 400);
  const words = normalize(question).split(/[^a-z0-9]+/);
  if (words.some((w) => BLOCKED_ROOTS.some((r) => w.startsWith(r))))
    return json({ error: "offensive" }, 400);

  const used = await usedToday(admin, userId);
  if (used >= DAILY_LIMIT)
    return json({ error: "limit", used, limit: DAILY_LIMIT }, 429);

  // memória curta: as últimas falas do chat, lidas do banco (não do navegador)
  const { data: recent } = await admin
    .from("mentor_messages")
    .select("role, content")
    .eq("user_id", userId)
    .eq("mode", "chat")
    .gte("created_at", new Date(Date.now() - 6 * 3_600_000).toISOString())
    .order("id", { ascending: false })
    .limit(HISTORY_TURNS);
  const history: ChatTurn[] = (recent ?? [])
    .reverse()
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  const context = await loadContext(admin, userId);
  const ai = await askGroq([
    { role: "system", content: MENTOR_SYSTEM_PROMPT },
    { role: "system", content: contextText(context) },
    ...history,
    { role: "user", content: question },
  ]);
  if (!ai.ok) return json({ error: ai.error }, 503);
  const answer = guard(ai.text, question);
  await log(admin, [
    { user_id: userId, role: "user", mode: "chat", content: question },
    {
      user_id: userId,
      role: "assistant",
      mode: "chat",
      content: answer.text,
      flagged: answer.flagged,
      model: ai.model,
    },
  ]);
  return json({
    answer: answer.text,
    flagged: answer.flagged,
    used: used + 1,
    limit: DAILY_LIMIT,
  });
}

// ---------------------------------------------------------------- explicar

async function explain(
  admin: Admin,
  userId: string,
  body: Record<string, unknown>,
) {
  const event = sanitizeEvent(body.event);
  if (!event) return json({ error: "bad_request" }, 400);
  const key = explainCacheKey(event);
  const question = `Por que isso aconteceu? (${key.slice(11)})`;

  const { data: hit } = await admin
    .from("mentor_cache")
    .select("answer, model")
    .eq("key", key)
    .maybeSingle();
  if (hit) {
    await log(admin, [
      { user_id: userId, role: "user", mode: "explain", content: question },
      {
        user_id: userId,
        role: "assistant",
        mode: "explain",
        content: hit.answer,
        cached: true,
        model: hit.model,
      },
    ]);
    return json({ answer: hit.answer, cached: true });
  }

  const used = await usedToday(admin, userId);
  if (used >= DAILY_LIMIT)
    return json({ error: "limit", used, limit: DAILY_LIMIT }, 429);
  const ai = await askGroq([
    { role: "system", content: MENTOR_SYSTEM_PROMPT },
    { role: "user", content: explainPrompt(event) },
  ]);
  if (!ai.ok) return json({ error: ai.error }, 503);
  const answer = guard(ai.text);
  // só respostas aprovadas entram no cache
  if (!answer.flagged)
    await admin
      .from("mentor_cache")
      .upsert({ key, answer: answer.text, model: ai.model });
  await log(admin, [
    { user_id: userId, role: "user", mode: "explain", content: question },
    {
      user_id: userId,
      role: "assistant",
      mode: "explain",
      content: answer.text,
      flagged: answer.flagged,
      model: ai.model,
    },
  ]);
  return json({ answer: answer.text, cached: false });
}

// ---------------------------------------------------------------- contexto

interface AssetRow {
  ticker: string;
  asset_type: string;
  sub_type: string | null;
  sector: string | null;
  subsector: string | null;
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

/** Resumo AGREGADO da carteira: setor → % da carteira e variação em 30 dias. */
async function loadContext(
  admin: Admin,
  userId: string,
): Promise<MentorContext> {
  const [positionsRes, publicRes] = await Promise.all([
    admin
      .from("positions")
      .select(
        "kind, ticker, quantity, fixed_value, assets(ticker, asset_type, sub_type, sector, subsector)",
      )
      .eq("user_id", userId),
    admin
      .from("public_profiles")
      .select("level, current_streak")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  if (positionsRes.error) throw positionsRes.error;
  const positions = positionsRes.data ?? [];
  const tickers = [
    ...new Set(positions.flatMap((p) => (p.ticker ? [p.ticker] : []))),
  ];
  const latest = new Map<string, number>();
  const past = new Map<string, number>();
  if (tickers.length > 0) {
    const [now, before] = await Promise.all([
      admin
        .from("asset_latest_prices")
        .select("ticker, close")
        .in("ticker", tickers),
      admin
        .from("asset_prices")
        .select("ticker, price_date, close")
        .in("ticker", tickers)
        .gte("price_date", daysAgo(40))
        .lte("price_date", daysAgo(30))
        .order("price_date", { ascending: false }),
    ]);
    for (const p of now.data ?? [])
      if (p.ticker && p.close !== null) latest.set(p.ticker, p.close);
    for (const p of before.data ?? [])
      if (!past.has(p.ticker)) past.set(p.ticker, p.close);
  }

  const bySector = new Map<
    string,
    { value: number; now: number; then: number }
  >();
  for (const p of positions) {
    const asset = p.assets as AssetRow | null;
    const sector =
      p.kind === "market" && asset
        ? mirrorForAsset({
            ticker: asset.ticker,
            assetType: asset.asset_type,
            subType: asset.sub_type,
            sector: asset.sector,
            subsector: asset.subsector,
          }).career
        : FIXED_INCOME_MIRROR.career;
    const s = bySector.get(sector) ?? { value: 0, now: 0, then: 0 };
    if (p.kind === "market") {
      const price = latest.get(p.ticker ?? "") ?? 0;
      const value = (p.quantity ?? 0) * price;
      s.value += value;
      const then = past.get(p.ticker ?? "");
      if (then) {
        s.now += value;
        s.then += (p.quantity ?? 0) * then;
      }
    } else {
      s.value += p.fixed_value ?? 0;
    }
    bySector.set(sector, s);
  }
  const total = [...bySector.values()].reduce((sum, s) => sum + s.value, 0);
  const sectors: SectorSummary[] = [...bySector.entries()].map(
    ([sector, s]) => ({
      sector,
      share: total > 0 ? s.value / total : 0,
      change30d: s.then > 0 ? s.now / s.then - 1 : null,
    }),
  );
  return {
    level: publicRes.data?.level ?? 1,
    currentStreak: publicRes.data?.current_streak ?? 0,
    hasReserve: bySector.has("saver"),
    sectors,
  };
}
