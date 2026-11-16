// Edge Function (Deno) que roda todo dia útil depois do pregão:
// busca a listagem completa da B3 na brapi.dev (3 páginas de 1000) e grava
// o catálogo de ativos e o preço de fechamento do dia no banco.
//
// Segurança: só aceita chamadas com o cabeçalho x-cron-secret correto
// (o pg_cron do próprio banco manda). O token da brapi fica nos segredos
// do Supabase, nunca no app.

import { createClient } from "npm:@supabase/supabase-js@2";

import { parseHistory, parseListPage, saoPauloDate } from "./parse.ts";

const PAGE_SIZE = 1000;
const MAX_PAGES = 10;
/** Máximo de ativos com histórico preenchido por execução (1 consulta cada). */
const MAX_BACKFILL = 40;

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) {
    return new Response("unauthorized", { status: 401 });
  }
  const token = Deno.env.get("BRAPI_TOKEN");
  if (!token) return new Response("missing BRAPI_TOKEN", { status: 500 });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const priceDate = saoPauloDate(new Date());
  let assets = 0;
  let prices = 0;

  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await fetch(
      `https://brapi.dev/api/quote/list?limit=${PAGE_SIZE}&page=${page}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    if (!res.ok) {
      return Response.json(
        { ok: false, page, status: res.status, assets, prices },
        { status: 502 },
      );
    }
    const json = await res.json();
    const parsed = parseListPage(json, priceDate);

    const a = await supabase.from("assets").upsert(
      parsed.assets.map((row) => ({
        ...row,
        active: true,
        updated_at: new Date().toISOString(),
      })),
    );
    if (a.error)
      return Response.json(
        { ok: false, step: "assets", error: a.error.message },
        { status: 500 },
      );
    const p = await supabase.from("asset_prices").upsert(parsed.prices);
    if (p.error)
      return Response.json(
        { ok: false, step: "prices", error: p.error.message },
        { status: 500 },
      );

    assets += parsed.assets.length;
    prices += parsed.prices.length;
    if (!json?.hasNextPage) break;
  }

  // Histórico: ativos que estão em alguma carteira e ainda têm poucos dias
  // gravados recebem o último mês (1 consulta por ativo; limite por execução).
  let backfilled = 0;
  const held = await supabase
    .from("positions")
    .select("ticker")
    .not("ticker", "is", null);
  const tickers = [
    ...new Set((held.data ?? []).map((r) => r.ticker as string)),
  ];
  if (tickers.length > 0) {
    const since = new Date(Date.now() - 20 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const recent = await supabase
      .from("asset_prices")
      .select("ticker")
      .in("ticker", tickers)
      .gte("price_date", since);
    const days = new Map<string, number>();
    for (const r of recent.data ?? [])
      days.set(r.ticker, (days.get(r.ticker) ?? 0) + 1);
    const missing = tickers
      .filter((t) => (days.get(t) ?? 0) < 5)
      .slice(0, MAX_BACKFILL);
    for (const ticker of missing) {
      const res = await fetch(
        `https://brapi.dev/api/quote/${ticker}?range=1mo&interval=1d`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) continue;
      const rows = parseHistory(await res.json(), ticker);
      // Não sobrescreve o fechamento de hoje, que veio da listagem.
      const past = rows.filter((r) => r.price_date < priceDate);
      if (past.length === 0) continue;
      const up = await supabase
        .from("asset_prices")
        .upsert(past, { ignoreDuplicates: true });
      if (!up.error) backfilled++;
    }
  }

  return Response.json({ ok: true, priceDate, assets, prices, backfilled });
});
