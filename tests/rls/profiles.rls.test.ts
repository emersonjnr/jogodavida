import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/database.types";

// Privacidade e permissões do perfil, contra o banco dev real.
// Roda com `npm run test:rls`; sem .env.local, é pulado.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function newPlayer() {
  return createClient<Database>(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

describe.skipIf(!url || !key)("RLS: profiles", () => {
  it("creates a profile automatically and keeps it private", async () => {
    const a = newPlayer();
    const b = newPlayer();
    const userA = (await a.auth.signInAnonymously()).data.user!;
    await b.auth.signInAnonymously();

    const own = await a
      .from("profiles")
      .select("id, level, xp")
      .eq("id", userA.id);
    expect(own.data).toEqual([{ id: userA.id, level: 1, xp: 0 }]);

    const spy = await b.from("profiles").select("id").eq("id", userA.id);
    expect(spy.data).toEqual([]);

    await b
      .from("profiles")
      .update({ username: "hacker_b" })
      .eq("id", userA.id);
    const after = await a
      .from("profiles")
      .select("username")
      .eq("id", userA.id);
    expect(after.data).toEqual([{ username: null }]);

    await a.rpc("delete_my_account");
    await b.rpc("delete_my_account");
  });

  it("does not let players change their own level or XP", async () => {
    const a = newPlayer();
    const user = (await a.auth.signInAnonymously()).data.user!;
    // Os tipos gerados não permitem, então forçamos para simular um ataque pelo console.
    const attempt = await a
      .from("profiles")
      .update({ level: 99, xp: 99999 } as never)
      .eq("id", user.id);
    expect(attempt.error).not.toBeNull();

    const ok = await a
      .from("profiles")
      .update({ username: `ok_${Date.now() % 1e9}` })
      .eq("id", user.id);
    expect(ok.error).toBeNull();
    await a.rpc("delete_my_account");
  });

  it("limits secondary careers (max 3, valid slugs, not the main one)", async () => {
    const a = newPlayer();
    const user = (await a.auth.signInAnonymously()).data.user!;
    const set = (secondary_careers: string[], main_career_id = "farmer") =>
      a
        .from("profiles")
        .update({ main_career_id, secondary_careers })
        .eq("id", user.id)
        .select("secondary_careers");

    const ok = await set(["builder", "merchant"]);
    expect(ok.error).toBeNull();
    expect(ok.data).toEqual([{ secondary_careers: ["builder", "merchant"] }]);
    expect((await set(["a", "b", "c", "d"])).error).not.toBeNull();
    expect((await set(["Bad Slug!"])).error).not.toBeNull();
    expect((await set(["farmer"])).error).not.toBeNull();

    await a.rpc("delete_my_account");
  });

  it("deletes the account and everything the player owns", async () => {
    const a = newPlayer();
    const user = (await a.auth.signInAnonymously()).data.user!;
    const insert = await a
      .from("city_buildings")
      .insert({ building_type: "vault", grid_x: 1, grid_y: 1 });
    expect(insert.error).toBeNull();

    const deleted = await a.rpc("delete_my_account");
    expect(deleted.error).toBeNull();

    // A sessão antiga não acha mais nada: perfil e construções foram apagados em cascata.
    const profile = await a.from("profiles").select("id").eq("id", user.id);
    const buildings = await a.from("city_buildings").select("id");
    expect(profile.data ?? []).toEqual([]);
    expect(buildings.data ?? []).toEqual([]);
  });

  it("visitors without login cannot call delete_my_account", async () => {
    const visitor = newPlayer();
    const result = await visitor.rpc("delete_my_account");
    expect(result.error).not.toBeNull();
  });
});
