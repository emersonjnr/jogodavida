"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { t } from "@/lib/i18n";
import { getBrowserSupabase } from "@/lib/supabase/client";

// Página para onde o link do e-mail (ou o Google) traz o jogador de volta.
// O cliente do Supabase lê o "?code=" da URL e cria a sessão sozinho; aqui só
// esperamos isso acontecer e mandamos o jogador para a conta.

function readError(): string | null {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  return params.get("error_description") ?? hash.get("error_description");
}

export function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getBrowserSupabase();
    const linkError = readError();
    if (linkError || !supabase) {
      // Atualiza depois do efeito, para não renderizar em cascata.
      queueMicrotask(() => setError(linkError ?? "Supabase"));
      return;
    }
    const code = new URLSearchParams(window.location.search).get("code");
    const finish = async () => {
      if (code) {
        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);
        // O cliente pode já ter trocado o código sozinho; só falha se não houver sessão.
        const { data } = await supabase.auth.getSession();
        if (exchangeError && !data.session) {
          setError(exchangeError.message);
          return;
        }
      }
      router.replace("/conta");
    };
    void finish();
  }, [router]);

  return (
    <main className="flex flex-1 items-center justify-center p-8 text-center">
      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {t("account.callback.error", { message: error })}
        </p>
      ) : (
        <p>{t("account.callback.loading")}</p>
      )}
    </main>
  );
}
