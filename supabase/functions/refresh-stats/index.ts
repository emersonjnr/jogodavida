// Edge Function (Deno): recalcula a progressão de UM jogador no servidor e
// publica a "vitrine" que os amigos podem ver (public_profiles).
//
// Por que no servidor? O nível que aparece para os outros não pode ser
// digitado pelo próprio jogador. Aqui usamos EXATAMENTE as mesmas funções do
// app (supabase/functions/_shared), lendo os dados do banco.
//
// Segurança:
// - Só calcula para quem está logado: o jogador é identificado pelo token
//   (Authorization: Bearer ...), nunca por um id enviado no corpo.
// - A vitrine nunca recebe valores em R$ (ver _shared/public-city.ts).

import { createClient } from "npm:@supabase/supabase-js@2";

import {
  FIXED_INCOME_MIRROR,
  mirrorForAsset,
  type Mirror,
} from "../_shared/mirror.ts";
import { computeProgress, sinceDates } from "../_shared/progress.ts";
import { publicCity } from "../_shared/public-city.ts";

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

interface AssetRow {
  ticker: string;
  asset_type: string;
  sub_type: string | null;
  sector: string | null;
  subsector: string | null;
}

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
  // Modo job diário: o pg_cron chama com a senha e recalculamos todo mundo
  // (assim os rankings ficam em dia mesmo para quem não abriu o jogo).
  const cronSecret = Deno.env.get("CRON_SECRET");
  if (cronSecret && req.headers.get("x-cron-secret") === cronSecret) {
    const { data, error } = await admin
      .from("profiles")
      .select("id")
      .not("onboarding_completed_at", "is", null)
      .limit(5000);
    if (error) return json({ error: "internal" }, 500);
    let ok = 0;
    for (const { id } of data ?? []) {
      try {
        await refreshUser(admin, id);
        ok++;
      } catch (e) {
        console.error("refresh-stats: user failed", id, e);
      }
    }
    return json({ refreshed: ok, total: (data ?? []).length });
  }

  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth.user) return json({ error: "unauthorized" }, 401);
  try {
    return json(await refreshUser(admin, auth.user.id));
  } catch (e) {
    console.error("refresh-stats:", e);
    return json({ error: "internal" }, 500);
  }
});

type Admin = ReturnType<typeof createClient>;

async function refreshUser(
  admin: Admin,
  userId: string,
): Promise<{ level: number; xp: number }> {
  {
    const [
      profileRes,
      positionsRes,
      contribRes,
      dividendsRes,
      buildingsRes,
      lessonsRes,
    ] = await Promise.all([
      admin
        .from("profiles")
        .select(
          "username, avatar, main_career_id, onboarding_completed_at, created_at",
        )
        .eq("id", userId)
        .single(),
      admin
        .from("positions")
        .select(
          "id, kind, ticker, quantity, fixed_value, created_at, assets(ticker, asset_type, sub_type, sector, subsector)",
        )
        .eq("user_id", userId),
      admin
        .from("contributions")
        .select("position_id, contributed_on")
        .eq("user_id", userId),
      admin
        .from("dividends")
        .select("position_id, received_on")
        .eq("user_id", userId),
      admin
        .from("city_buildings")
        .select("building_type, grid_x, grid_y, current_level, position_id")
        .eq("user_id", userId),
      admin
        .from("lesson_completions")
        .select("lesson_slug, completed_at")
        .eq("user_id", userId),
    ]);
    for (const r of [
      profileRes,
      positionsRes,
      contribRes,
      dividendsRes,
      buildingsRes,
      lessonsRes,
    ])
      if (r.error) throw r.error;
    const profile = profileRes.data!;
    const positions = positionsRes.data ?? [];

    // ---- preços: último fechamento e ~1 ano de histórico ----
    const tickers = [
      ...new Set(positions.flatMap((p) => (p.ticker ? [p.ticker] : []))),
    ];
    const latest = new Map<string, number>();
    const history = new Map<string, { date: string; close: number }[]>();
    if (tickers.length > 0) {
      const { data, error } = await admin
        .from("asset_latest_prices")
        .select("ticker, close")
        .in("ticker", tickers);
      if (error) throw error;
      for (const p of data ?? [])
        if (p.ticker && p.close !== null) latest.set(p.ticker, p.close);
      const since = new Date(Date.now() - 400 * 86_400_000)
        .toISOString()
        .slice(0, 10);
      for (let from = 0; from < 50_000; from += 1000) {
        const page = await admin
          .from("asset_prices")
          .select("ticker, price_date, close")
          .in("ticker", tickers)
          .gte("price_date", since)
          .order("price_date")
          .order("ticker")
          .range(from, from + 999);
        if (page.error) throw page.error;
        for (const row of page.data ?? []) {
          const list = history.get(row.ticker) ?? [];
          list.push({ date: row.price_date, close: row.close });
          history.set(row.ticker, list);
        }
        if ((page.data ?? []).length < 1000) break;
      }
    }

    // ---- progressão (mesma função do app) ----
    const contributions = (contribRes.data ?? []).map((c) => ({
      positionId: c.position_id,
      date: c.contributed_on,
    }));
    const mirrors = new Map<string, Mirror>();
    for (const p of positions) {
      const asset = p.assets as AssetRow | null;
      mirrors.set(
        p.id,
        p.kind === "market" && asset
          ? mirrorForAsset({
              ticker: asset.ticker,
              assetType: asset.asset_type,
              subType: asset.sub_type,
              sector: asset.sector,
              subsector: asset.subsector,
            })
          : FIXED_INCOME_MIRROR,
      );
    }
    const since = sinceDates(
      positions.map((p) => ({ id: p.id, createdAt: p.created_at })),
      contributions,
    );
    const progress = computeProgress({
      today: saoPauloToday(),
      accountSince: profile.created_at.slice(0, 10),
      positions: positions.map((p) => ({
        id: p.id,
        sector: mirrors.get(p.id)!.career,
        ticker: p.ticker,
        quantity: p.kind === "market" ? p.quantity : null,
        since: since.get(p.id)!,
      })),
      contributions,
      dividends: (dividendsRes.data ?? []).map((d) => ({
        positionId: d.position_id,
        date: d.received_on,
      })),
      history,
      lessons: (lessonsRes.data ?? []).map((l) => ({
        slug: l.lesson_slug,
        date: l.completed_at.slice(0, 10),
      })),
    });

    // ---- cidade pública (tamanho pelo percentual, nunca R$) ----
    const values = new Map(
      positions.map((p) => [
        p.id,
        {
          value:
            p.kind === "market"
              ? (p.quantity ?? 0) * (latest.get(p.ticker ?? "") ?? 0)
              : (p.fixed_value ?? 0),
          variety: mirrors.get(p.id)!.variety,
        },
      ]),
    );
    const city = publicCity(
      (buildingsRes.data ?? []).map((b) => ({
        type: b.building_type,
        x: b.grid_x,
        y: b.grid_y,
        level: b.current_level,
        positionId: b.position_id,
      })),
      values,
    );

    // Temporada = mês. No primeiro cálculo do mês guardamos o XP de partida;
    // o ranking "Evolução" mostra quanto XP cada um ganhou desde então.
    const season = saoPauloToday().slice(0, 7);
    const { data: previous } = await admin
      .from("public_profiles")
      .select("season, season_xp_start, xp")
      .eq("user_id", userId)
      .maybeSingle();
    const seasonXpStart =
      previous && previous.season === season
        ? previous.season_xp_start
        : (previous?.xp ?? 0);

    const { error: upsertError } = await admin.from("public_profiles").upsert({
      user_id: userId,
      username: profile.username,
      avatar: profile.avatar,
      main_career_id: profile.main_career_id,
      level: progress.level,
      xp: progress.xp,
      sectors: progress.sectors,
      longest_streak: progress.longestStreak,
      current_streak: progress.currentStreak,
      season,
      season_xp_start: Math.min(seasonXpStart, progress.xp),
      lessons_done: progress.lessonsDone,
      achievements: progress.achievements.filter((a) => a.unlockedOn),
      city,
      updated_at: new Date().toISOString(),
    });
    if (upsertError) throw upsertError;
    // o perfil privado passa a guardar o mesmo nível calculado pelo servidor
    await admin
      .from("profiles")
      .update({ level: progress.level, xp: progress.xp })
      .eq("id", userId);

    return { level: progress.level, xp: progress.xp };
  }
}
