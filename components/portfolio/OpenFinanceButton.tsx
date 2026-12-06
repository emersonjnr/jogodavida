"use client";

import { useState } from "react";

import type { StatementResult } from "@/lib/import/statement";
import { t } from "@/lib/i18n";
import { getBrowserSupabase } from "@/lib/supabase/client";

// "Conectar minha corretora": abre o widget da Pluggy (Open Finance), o
// jogador escolhe a instituição e autoriza. O servidor lê os investimentos,
// apaga a conexão e devolve a lista para revisão (nada é salvo sem confirmar).

const ENABLED = process.env.NEXT_PUBLIC_OPEN_FINANCE === "1";
const SANDBOX = process.env.NEXT_PUBLIC_PLUGGY_SANDBOX === "1";

// mensagem amigável + o detalhe técnico curto, para dar para saber o que houve
const withCode = (e: unknown) => {
  const detail =
    e && typeof e === "object" && "message" in e
      ? String((e as { message: unknown }).message)
      : String(e ?? "");
  return detail
    ? `${t("openFinance.error")} (${detail.slice(0, 80)})`
    : t("openFinance.error");
};

export function OpenFinanceButton({
  disabled,
  onStart,
  onResult,
  onError,
}: {
  disabled: boolean;
  onStart: () => void;
  onResult: (result: StatementResult) => void;
  onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const supabase = getBrowserSupabase();
  if (!ENABLED || !supabase) return null;

  async function call<T>(path: string, body: unknown): Promise<T> {
    const { data } = await supabase!.auth.getSession();
    const res = await fetch(path, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${data.session?.access_token ?? ""}`,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`${path.split("/").pop()} ${res.status}`);
    return (await res.json()) as T;
  }

  async function connect() {
    onStart();
    setBusy(true);
    try {
      const { accessToken } = await call<{ accessToken: string }>(
        "/api/open-finance/token",
        {},
      );
      const { PluggyConnect } = await import("pluggy-connect-sdk");
      const widget = new PluggyConnect({
        connectToken: accessToken,
        includeSandbox: SANDBOX,
        onSuccess: async ({ item }) => {
          try {
            onResult(
              await call<StatementResult>("/api/open-finance/investments", {
                itemId: item.id,
              }),
            );
          } catch (e) {
            console.error("open finance:", e);
            onError(withCode(e));
          } finally {
            setBusy(false);
          }
        },
        onError: (e) => {
          console.error("open finance widget:", e.message);
          onError(withCode(e));
          setBusy(false);
        },
        onClose: () => setBusy(false),
      });
      await widget.init();
    } catch (e) {
      console.error("open finance:", e);
      onError(withCode(e));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-1 rounded-xl bg-emerald-50 p-3">
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => void connect()}
        className="self-start rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm active:translate-y-px disabled:opacity-40"
        data-testid="open-finance"
      >
        {busy ? t("openFinance.busy") : t("openFinance.connect")}
      </button>
      <p className="text-xs text-emerald-900">{t("openFinance.hint")}</p>
    </div>
  );
}
