import { createClient } from "@supabase/supabase-js";

// Lado servidor da integração com a Pluggy (Open Finance).
// As chaves PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET só existem no servidor.

const API = "https://api.pluggy.ai";

export const openFinanceConfigured = () =>
  Boolean(process.env.PLUGGY_CLIENT_ID && process.env.PLUGGY_CLIENT_SECRET);

/** Jogador da requisição, pelo token do Supabase no cabeçalho Authorization. */
export async function requestUser(
  req: Request,
): Promise<{ id: string } | null> {
  const token = (req.headers.get("authorization") ?? "").replace(
    /^Bearer\s+/i,
    "",
  );
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !key) return null;
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  return error || !data.user ? null : { id: data.user.id };
}

async function apiKey(): Promise<string> {
  const res = await fetch(`${API}/auth`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      clientId: process.env.PLUGGY_CLIENT_ID,
      clientSecret: process.env.PLUGGY_CLIENT_SECRET,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`pluggy auth ${res.status}`);
  return ((await res.json()) as { apiKey: string }).apiKey;
}

export async function pluggy<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-api-key": await apiKey(),
      ...init.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`pluggy ${path.split("?")[0]} ${res.status}`);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}
