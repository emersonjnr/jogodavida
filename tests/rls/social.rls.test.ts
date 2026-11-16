import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/database.types";

// Fase 5 (PROMPT 7.4): amigos veem a vitrine pública, mas NUNCA valores em R$.
// Contra o banco dev real e a Edge Function refresh-stats.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function newPlayer() {
  return createClient<Database>(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function player(name: string) {
  const c = newPlayer();
  const user = (await c.auth.signInAnonymously()).data.user!;
  await c
    .from("profiles")
    .update({ username: `${name}_${Date.now() % 1e8}` })
    .eq("id", user.id);
  const code = (
    await c.from("profiles").select("friend_code").eq("id", user.id).single()
  ).data!.friend_code;
  return { c, id: user.id, code };
}

describe.skipIf(!url || !key)("RLS: friends and public profiles", () => {
  it("friends see the public showcase but never money; strangers see nothing", async () => {
    const a = await player("ana");
    const b = await player("bia");
    const stranger = await player("eve");
    try {
      // A tem uma carteira de R$ 12.345,67 numa fazenda e no cofre.
      const pos = await a.c
        .from("positions")
        .insert({
          kind: "market",
          ticker: "PETR4",
          quantity: 37,
          average_price: 40,
        })
        .select("id")
        .single();
      expect(pos.error).toBeNull();
      await a.c.from("positions").insert({
        kind: "fixed_income",
        label: "Tesouro Selic",
        fixed_value: 12345.67,
      });
      await a.c.from("city_buildings").insert({
        building_type: "office",
        grid_x: 3,
        grid_y: 3,
        current_level: 1,
        position_id: pos.data!.id,
      });

      // O servidor calcula e publica a vitrine de A.
      const refreshed = await a.c.functions.invoke("refresh-stats", {
        body: {},
      });
      expect(refreshed.error).toBeNull();
      expect(refreshed.data.level).toBeGreaterThanOrEqual(1);

      // Antes de serem amigos, B não vê a vitrine de A.
      expect(
        (
          await b.c
            .from("public_profiles")
            .select("user_id")
            .eq("user_id", a.id)
        ).data,
      ).toEqual([]);

      // Código errado, o próprio código e código certo.
      expect(
        (await b.c.rpc("add_friend", { code: "NAOEXISTE123" })).error,
      ).not.toBeNull();
      expect(
        (await b.c.rpc("add_friend", { code: b.code })).error,
      ).not.toBeNull();
      const added = await b.c.rpc("add_friend", { code: a.code.toLowerCase() });
      expect(added.error).toBeNull();
      expect(added.data).toBe(a.id);

      // Agora B vê a vitrine... sem nenhum valor em R$ nem código do ativo.
      const showcase = await b.c
        .from("public_profiles")
        .select("*")
        .eq("user_id", a.id)
        .single();
      expect(showcase.error).toBeNull();
      expect(showcase.data!.city).toEqual([
        expect.objectContaining({ type: "office", x: 3, y: 3 }),
      ]);
      const text = JSON.stringify(showcase.data);
      expect(text).not.toMatch(/12345|12\.345|PETR4|"37"|fixed_value|quantity/);

      // ...mas continua sem ler perfil privado, carteira, aportes e proventos.
      for (const table of [
        "profiles",
        "positions",
        "contributions",
        "dividends",
      ] as const) {
        const rows = await b.c.from(table).select("*");
        expect(JSON.stringify(rows.data ?? [])).not.toContain(a.id);
      }

      // Ninguém escreve a vitrine pelo app (nem o próprio dono).
      await a.c
        .from("public_profiles")
        .update({ level: 99 })
        .eq("user_id", a.id);
      await b.c
        .from("public_profiles")
        .update({ level: 99 })
        .eq("user_id", a.id);
      const level = await a.c
        .from("public_profiles")
        .select("level")
        .eq("user_id", a.id)
        .single();
      expect(level.data!.level).toBeLessThan(99);

      // Estranho não vê a vitrine nem a amizade.
      expect(
        (
          await stranger.c
            .from("public_profiles")
            .select("user_id")
            .eq("user_id", a.id)
        ).data,
      ).toEqual([]);
      expect((await stranger.c.from("friendships").select("*")).data).toEqual(
        [],
      );

      // Curtidas: só entre amigos, uma por dia.
      expect(
        (
          await b.c
            .from("city_likes")
            .insert({ from_user: b.id, to_user: a.id })
        ).error,
      ).toBeNull();
      expect(
        (
          await b.c
            .from("city_likes")
            .insert({ from_user: b.id, to_user: a.id })
        ).error,
      ).not.toBeNull();
      expect(
        (
          await stranger.c
            .from("city_likes")
            .insert({ from_user: stranger.id, to_user: a.id })
        ).error,
      ).not.toBeNull();
      const received = await a.c
        .from("city_likes")
        .select("from_user")
        .eq("to_user", a.id);
      expect(received.data).toEqual([{ from_user: b.id }]);

      // Desfazer a amizade corta o acesso.
      await b.c
        .from("friendships")
        .delete()
        .or(`user_a.eq.${b.id},user_b.eq.${b.id}`);
      expect(
        (
          await b.c
            .from("public_profiles")
            .select("user_id")
            .eq("user_id", a.id)
        ).data,
      ).toEqual([]);
    } finally {
      for (const p of [a, b, stranger]) await p.c.rpc("delete_my_account");
    }
  });

  it("refresh-stats refuses calls without a logged-in player", async () => {
    const visitor = newPlayer();
    const result = await visitor.functions.invoke("refresh-stats", {
      body: {},
    });
    expect(result.error).not.toBeNull();
  });
});
