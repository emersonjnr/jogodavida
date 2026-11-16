import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

// Cliente do Supabase para o NAVEGADOR. Usa só a chave pública (publishable):
// quem protege os dados são as regras de RLS no banco.

export type AppSupabaseClient = SupabaseClient<Database>;

let client: AppSupabaseClient | null | undefined;

/** Retorna o cliente, ou `null` se as variáveis de ambiente não estiverem configuradas. */
export function getBrowserSupabase(): AppSupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  client = url && key ? createBrowserClient<Database>(url, key) : null;
  return client;
}
