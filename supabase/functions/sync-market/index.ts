// Edge Function (Deno) que roda todo dia útil depois do pregão:
// busca a listagem completa da B3 na brapi.dev (3 páginas de 1000) e grava
// o catálogo de ativos e o preço de fechamento do dia no banco.
//
// Segurança: só aceita chamadas com o cabeçalho x-cron-secret correto
// (o pg_cron do próprio banco manda). O token da brapi fica nos segredos
// do Supabase, nunca no app.

import { createClient } from "npm:@supabase/supabase-js@2";

import { parseListPage, saoPauloDate } from "./parse.ts";

const PAGE_SIZE = 1000;
const MAX_PAGES = 10;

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

  return Response.json({ ok: true, priceDate, assets, prices });
});
