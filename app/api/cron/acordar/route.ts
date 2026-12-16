// Chamado pela Vercel Cron 1x por dia (vercel.json). O plano grátis do Supabase pausa o projeto
// depois de 7 dias sem uso; uma consulta pequena por dia mantém o banco acordado.
import { createClient } from "@supabase/supabase-js";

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
  // erro com código (ex.: sem permissão para visitante) = o banco respondeu, então está acordado
  const awake = !error || Boolean(error.code);
  return Response.json(
    { ok: awake, at: new Date().toISOString() },
    { status: awake ? 200 : 502 },
  );
}
