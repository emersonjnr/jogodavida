import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/database.types";
import {
  MODERATION_EXAMPLES,
  moderate,
} from "@/supabase/functions/_shared/moderation.ts";

// Fase 5, parte 2: vizinhanças, chat moderado, denúncias e desafio coletivo.
// Contra o banco dev real.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function newClient() {
  return createClient<Database>(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function player() {
  const c = newClient();
  const id = (await c.auth.signInAnonymously()).data.user!.id;
  return { c, id };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe.skipIf(!url || !key)("RLS: neighborhoods and chat", () => {
  it("the database moderation agrees with the app's moderation", async () => {
    const a = await player();
    try {
      for (const [text] of MODERATION_EXAMPLES) {
        const db = await a.c.rpc("moderation_problem", { body: text });
        expect(db.error).toBeNull();
        const app = moderate(text);
        expect([text, db.data ?? null]).toEqual([
          text,
          app.ok ? null : app.reason,
        ]);
      }
    } finally {
      await a.c.rpc("delete_my_account");
    }
  });

  it("members share the chat, strangers see nothing, reports hide abuse", async () => {
    const [a, b, d, e, stranger] = await Promise.all([
      player(),
      player(),
      player(),
      player(),
      player(),
    ]);
    try {
      // nome ofensivo não passa
      expect(
        (await a.c.rpc("create_neighborhood", { hood_name: "Rua do idiota" }))
          .error?.message,
      ).toContain("invalid_name");
      const created = await a.c.rpc("create_neighborhood", {
        hood_name: "Rua das Flores",
      });
      expect(created.error).toBeNull();
      const hood = (await a.c.from("neighborhoods").select("*").single()).data!;
      // um jogador = uma vizinhança
      expect(
        (await a.c.rpc("create_neighborhood", { hood_name: "Outra" })).error
          ?.message,
      ).toContain("already_member");

      expect(
        (await b.c.rpc("join_neighborhood", { code: "ERRADO" })).error?.message,
      ).toContain("invalid_code");
      for (const p of [b, d, e])
        expect(
          (
            await p.c.rpc("join_neighborhood", {
              code: hood.invite_code.toLowerCase(),
            })
          ).error,
        ).toBeNull();

      // chat: mensagem normal passa; promoção de ativo e ofensa são barradas
      const hello = await a.c
        .from("neighborhood_messages")
        .insert({
          neighborhood_id: hood.id,
          user_id: a.id,
          body: "Oi, vizinhos!",
        })
        .select("id")
        .single();
      expect(hello.error).toBeNull();
      await wait(3100);
      expect(
        (
          await a.c.from("neighborhood_messages").insert({
            neighborhood_id: hood.id,
            user_id: a.id,
            body: "Compre PETR4 agora",
          })
        ).error?.message,
      ).toContain("message_promotion");
      // limite de envio: duas mensagens seguidas
      await b.c
        .from("neighborhood_messages")
        .insert({ neighborhood_id: hood.id, user_id: b.id, body: "Olá!" });
      expect(
        (
          await b.c.from("neighborhood_messages").insert({
            neighborhood_id: hood.id,
            user_id: b.id,
            body: "Olá de novo",
          })
        ).error?.message,
      ).toContain("message_rate_limit");
      // ninguém escreve em nome de outro
      expect(
        (
          await b.c.from("neighborhood_messages").insert({
            neighborhood_id: hood.id,
            user_id: a.id,
            body: "Sou a Ana (mentira)",
          })
        ).error,
      ).not.toBeNull();

      // vizinhos leem o chat; estranho não vê nada
      expect(
        (await b.c.from("neighborhood_messages").select("body")).data?.map(
          (m) => m.body,
        ),
      ).toContain("Oi, vizinhos!");
      for (const table of [
        "neighborhoods",
        "neighborhood_members",
        "neighborhood_messages",
      ] as const)
        expect((await stranger.c.from(table).select("*")).data).toEqual([]);
      expect(
        (
          await stranger.c.from("neighborhood_messages").insert({
            neighborhood_id: hood.id,
            user_id: stranger.id,
            body: "intruso",
          })
        ).error,
      ).not.toBeNull();
      expect((await stranger.c.rpc("neighborhood_challenges")).data).toEqual(
        [],
      );

      // denúncias: o autor não denuncia a si mesmo; com 3 denúncias some
      expect(
        (
          await a.c.from("message_reports").insert({
            message_id: hello.data!.id,
            reporter_id: a.id,
            reason: "spam",
          })
        ).error,
      ).not.toBeNull();
      for (const p of [b, d, e])
        expect(
          (
            await p.c.from("message_reports").insert({
              message_id: hello.data!.id,
              reporter_id: p.id,
              reason: "spam",
            })
          ).error,
        ).toBeNull();
      const seenByB = await b.c
        .from("neighborhood_messages")
        .select("id")
        .eq("id", hello.data!.id);
      expect(seenByB.data).toEqual([]);
      const seenByAuthor = await a.c
        .from("neighborhood_messages")
        .select("hidden")
        .eq("id", hello.data!.id)
        .single();
      expect(seenByAuthor.data?.hidden).toBe(true);

      // desafio do mês: conta aportes (quantidade), nunca valores
      const pos = await d.c
        .from("positions")
        .insert({ kind: "fixed_income", label: "CDB", fixed_value: 9999.99 })
        .select("id")
        .single();
      await d.c
        .from("contributions")
        .insert({ position_id: pos.data!.id, amount: 9999.99 });
      const challenges = (await a.c.rpc("neighborhood_challenges")).data!;
      const now = challenges.at(-1)!;
      expect(now).toEqual(
        expect.objectContaining({ contributions: 1, goal: 8, done: false }),
      );
      expect(JSON.stringify(challenges)).not.toContain("9999");

      // quem sai perde o acesso
      await e.c.rpc("leave_neighborhood");
      expect(
        (await e.c.from("neighborhood_messages").select("id")).data,
      ).toEqual([]);
    } finally {
      for (const p of [a, b, d, e, stranger])
        await p.c.rpc("delete_my_account");
    }
    // vizinhança vazia some junto (conferido por um jogador novo: nada visível)
  });
});
