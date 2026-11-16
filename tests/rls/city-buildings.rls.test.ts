import { createClient } from "@supabase/supabase-js";
import { afterAll, describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/database.types";

// Teste de PRIVACIDADE contra o banco de verdade (projeto dev do Supabase).
// Dois jogadores anônimos: o B não pode ver, alterar nem apagar a cidade do A.
// Roda com `npm run test:rls` (precisa do .env.local); no CI sem variáveis, é pulado.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const configured = Boolean(url && key);

function newPlayer() {
  return createClient<Database>(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

describe.skipIf(!configured)("RLS: city_buildings", () => {
  const playerA = newPlayer();
  const playerB = newPlayer();
  const visitor = newPlayer(); // sem login
  const buildingId = crypto.randomUUID();

  afterAll(async () => {
    await playerA.from("city_buildings").delete().eq("id", buildingId);
  });

  it("each player only sees and changes their own buildings", async () => {
    const a = await playerA.auth.signInAnonymously();
    const b = await playerB.auth.signInAnonymously();
    expect(a.error).toBeNull();
    expect(b.error).toBeNull();

    const insert = await playerA.from("city_buildings").insert({
      id: buildingId,
      building_type: "house",
      grid_x: 1,
      grid_y: 1,
    });
    expect(insert.error).toBeNull();

    const ownView = await playerA
      .from("city_buildings")
      .select("id")
      .eq("id", buildingId);
    expect(ownView.data).toHaveLength(1);

    // B não enxerga a construção de A...
    const otherView = await playerB
      .from("city_buildings")
      .select("id")
      .eq("id", buildingId);
    expect(otherView.data).toEqual([]);

    // ...nem consegue alterar ou apagar (o banco simplesmente não encontra a linha).
    await playerB
      .from("city_buildings")
      .update({ current_level: 5 })
      .eq("id", buildingId);
    await playerB.from("city_buildings").delete().eq("id", buildingId);
    const after = await playerA
      .from("city_buildings")
      .select("current_level")
      .eq("id", buildingId);
    expect(after.data).toEqual([{ current_level: 1 }]);

    // B também não consegue criar construção em nome de A.
    const spoof = await playerB.from("city_buildings").insert({
      user_id: a.data.user!.id,
      building_type: "house",
      grid_x: 2,
      grid_y: 2,
    });
    expect(spoof.error).not.toBeNull();
  });

  it("visitors without login cannot read anything", async () => {
    const result = await visitor.from("city_buildings").select("id");
    expect(result.data ?? []).toEqual([]);
  });

  it("the database rejects invalid levels", async () => {
    const result = await playerA.from("city_buildings").insert({
      building_type: "house",
      grid_x: 3,
      grid_y: 3,
      current_level: 9,
    });
    expect(result.error).not.toBeNull();
  });
});
