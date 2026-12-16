// Chamado pela Vercel Cron 1x por dia (vercel.json). O plano grátis do Supabase pausa o projeto
// depois de 7 dias sem uso; uma consulta pequena por dia mantém o banco acordado.
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    return Response.json(
      { ok: false, error: "supabase não configurado" },
      { status: 500 },
    );
  const { error } = await createClient(url, key, {
    auth: { persistSession: false },
  })
    .from("profiles")
    .select("id", { head: true, count: "exact" })
    .limit(1);
  return Response.json(
    { ok: !error, at: new Date().toISOString() },
    { status: error ? 502 : 200 },
  );
}
