import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/database.types";

// PROMPT 12: "usuário B não consegue ler valores em R$ do usuário A" — testado aqui.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function newPlayer() {
  return createClient<Database>(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

describe.skipIf(!url || !key)("RLS: market data and portfolio", () => {
  it("market data is readable by players, but not by visitors, and nobody can write it", async () => {
    const visitor = newPlayer();
    const anon = await visitor.from("assets").select("ticker").limit(1);
    expect(anon.data ?? []).toEqual([]);

    const a = newPlayer();
    await a.auth.signInAnonymously();
    const read = await a
      .from("asset_latest_prices")
      .select("ticker, close")
      .eq("ticker", "PETR4");
    expect(read.data?.[0]?.ticker).toBe("PETR4");

    const write = await a
      .from("asset_prices")
      .insert({ ticker: "PETR4", price_date: "2000-01-01", close: 1 });
    expect(write.error).not.toBeNull();
    await a.rpc("delete_my_account");
  });

  it("player B cannot see or touch player A's portfolio (values in R$)", async () => {
    const a = newPlayer();
    const b = newPlayer();
    await a.auth.signInAnonymously();
    await b.auth.signInAnonymously();

    const pos = await a
      .from("positions")
      .insert({
        kind: "market",
        ticker: "PETR4",
        quantity: 10,
        average_price: 40,
      })
      .select("id")
      .single();
    expect(pos.error).toBeNull();
    const positionId = pos.data!.id;
    const contrib = await a
      .from("contributions")
      .insert({ position_id: positionId, amount: 400 });
    expect(contrib.error).toBeNull();

    // B não vê posições nem aportes de A.
    expect((await b.from("positions").select("id")).data).toEqual([]);
    expect((await b.from("contributions").select("id")).data).toEqual([]);

    // B não consegue alterar a posição de A...
    await b.from("positions").update({ quantity: 999 }).eq("id", positionId);
    const after = await a
      .from("positions")
      .select("quantity")
      .eq("id", positionId)
      .single();
    expect(after.data?.quantity).toBe(10);

    // ...nem registrar aporte nela, nem ligar uma construção dele à posição de A.
    const spoofContribution = await b
      .from("contributions")
      .insert({ position_id: positionId, amount: 1 });
    expect(spoofContribution.error).not.toBeNull();
    const spoofBuilding = await b.from("city_buildings").insert({
      building_type: "house",
      grid_x: 1,
      grid_y: 1,
      position_id: positionId,
    });
    expect(spoofBuilding.error).not.toBeNull();

    // Apagar a posição apaga aportes e a construção ligada.
    const building = await a
      .from("city_buildings")
      .insert({
        building_type: "office",
        grid_x: 2,
        grid_y: 2,
        position_id: positionId,
      })
      .select("id")
      .single();
    expect(building.error).toBeNull();
    await a.from("positions").delete().eq("id", positionId);
    expect((await a.from("contributions").select("id")).data).toEqual([]);
    expect(
      (await a.from("city_buildings").select("id").eq("id", building.data!.id))
        .data,
    ).toEqual([]);

    await a.rpc("delete_my_account");
    await b.rpc("delete_my_account");
  });

  it("dividends (proventos) are private and only attach to own positions", async () => {
    const a = newPlayer();
    const b = newPlayer();
    await a.auth.signInAnonymously();
    await b.auth.signInAnonymously();
    const pos = await a
      .from("positions")
      .insert({
        kind: "market",
        ticker: "PETR4",
        quantity: 5,
        average_price: 40,
      })
      .select("id")
      .single();
    const positionId = pos.data!.id;

    const own = await a
      .from("dividends")
      .insert({ position_id: positionId, amount: 12.5, kind: "dividend" });
    expect(own.error).toBeNull();
    expect((await b.from("dividends").select("id")).data).toEqual([]);

    const spoof = await b
      .from("dividends")
      .insert({ position_id: positionId, amount: 1 });
    expect(spoof.error).not.toBeNull();
    const badKind = await a
      .from("dividends")
      .insert({ position_id: positionId, amount: 1, kind: "bonus" });
    expect(badKind.error).not.toBeNull();

    await a.rpc("delete_my_account");
    await b.rpc("delete_my_account");
  });

  it("rejects invalid positions", async () => {
    const a = newPlayer();
    await a.auth.signInAnonymously();
    const noTicker = await a
      .from("positions")
      .insert({ kind: "market", quantity: 1 });
    expect(noTicker.error).not.toBeNull();
    const negative = await a
      .from("positions")
      .insert({ kind: "fixed_income", label: "CDB", fixed_value: -5 });
    expect(negative.error).not.toBeNull();
    await a.rpc("delete_my_account");
  });
});
