import {
  FIXED_INCOME_MIRROR,
  mirrorForAsset,
  type AssetInfo,
} from "@/lib/market-data/classify";
import type { AppSupabaseClient } from "@/lib/supabase/client";

import type {
  AssetSearchResult,
  ContributionRecord,
  DividendKind,
  DividendRecord,
  PortfolioPosition,
} from "./types";
import type { PricePoint } from "@/lib/journal/journal";
import { newAveragePrice } from "./valuation";

// Carteira no Supabase. O RLS garante que cada jogador só vê e altera a própria.
// Preços e catálogo de ativos são dados públicos de mercado (job sync-market).

type AssetRow = {
  ticker: string;
  name: string;
  asset_type: string;
  sub_type: string | null;
  sector: string | null;
  subsector: string | null;
};

type PriceRow = {
  ticker: string | null;
  close: number | null;
  change_pct: number | null;
  price_date: string | null;
};

function info(a: AssetRow): AssetInfo {
  return {
    ticker: a.ticker,
    assetType: a.asset_type,
    subType: a.sub_type,
    sector: a.sector,
    subsector: a.subsector,
  };
}

/** Escapa caracteres especiais do filtro "or" do PostgREST e do ILIKE. */
function cleanQuery(q: string): string {
  return q
    .replace(/[%_,().*\\]/g, " ")
    .trim()
    .slice(0, 40);
}

export class PortfolioRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  private async latestPrices(
    tickers: string[],
  ): Promise<Map<string, PriceRow>> {
    if (tickers.length === 0) return new Map();
    const { data, error } = await this.supabase
      .from("asset_latest_prices")
      .select("ticker, close, change_pct, price_date")
      .in("ticker", tickers);
    if (error) throw error;
    return new Map((data ?? []).map((p) => [p.ticker ?? "", p]));
  }

  /** Busca neutra no catálogo (por código ou nome), sem destacar nem ordenar por "popularidade". */
  async searchAssets(query: string): Promise<AssetSearchResult[]> {
    const q = cleanQuery(query);
    if (q.length < 2) return [];
    const { data, error } = await this.supabase
      .from("assets")
      .select("ticker, name, asset_type, sub_type, sector, subsector")
      .eq("active", true)
      .or(`ticker.ilike.${q.toUpperCase()}%,name.ilike.%${q}%`)
      .order("ticker")
      .limit(12);
    if (error) throw error;
    const prices = await this.latestPrices((data ?? []).map((a) => a.ticker));
    return (data ?? []).map((a) => {
      const price = prices.get(a.ticker);
      return {
        ticker: a.ticker,
        name: a.name,
        subType: a.sub_type,
        close: price?.close ?? null,
        priceDate: price?.price_date ?? null,
        mirror: mirrorForAsset(info(a)),
      };
    });
  }

  async listPositions(): Promise<PortfolioPosition[]> {
    const { data, error } = await this.supabase
      .from("positions")
      .select(
        "id, kind, ticker, label, quantity, average_price, fixed_value, created_at, assets(ticker, name, asset_type, sub_type, sector, subsector)",
      )
      .order("created_at");
    if (error) throw error;
    const rows = data ?? [];
    const prices = await this.latestPrices(
      rows.map((r) => r.ticker).filter((t): t is string => Boolean(t)),
    );
    return rows.map((r) => {
      const asset = r.assets as AssetRow | null;
      const price = r.ticker ? prices.get(r.ticker) : undefined;
      const market = r.kind === "market" && asset;
      return {
        id: r.id,
        kind: r.kind === "market" ? "market" : "fixed_income",
        ticker: r.ticker,
        name: market ? asset.name : (r.label ?? ""),
        quantity: r.quantity,
        averagePrice: r.average_price,
        fixedValue: r.fixed_value,
        close: price?.close ?? null,
        changePct: price?.change_pct ?? null,
        priceDate: price?.price_date ?? null,
        mirror: market ? mirrorForAsset(info(asset)) : FIXED_INCOME_MIRROR,
        createdAt: r.created_at,
      };
    });
  }

  async listContributions(): Promise<ContributionRecord[]> {
    const { data, error } = await this.supabase
      .from("contributions")
      .select("id, position_id, contributed_on, amount")
      .order("contributed_on");
    if (error) throw error;
    return (data ?? []).map((c) => ({
      id: c.id,
      positionId: c.position_id,
      date: c.contributed_on,
      amount: c.amount,
    }));
  }

  async listDividends(): Promise<DividendRecord[]> {
    const { data, error } = await this.supabase
      .from("dividends")
      .select("id, position_id, received_on, amount, kind")
      .order("received_on");
    if (error) throw error;
    return (data ?? []).map((d) => ({
      id: d.id,
      positionId: d.position_id,
      date: d.received_on,
      amount: d.amount,
      kind: (["dividend", "jcp", "rent", "interest"].includes(d.kind)
        ? d.kind
        : "dividend") as DividendKind,
    }));
  }

  async addDividend(input: {
    positionId: string;
    amount: number;
    kind: DividendKind;
    date: string;
  }): Promise<void> {
    const { error } = await this.supabase.from("dividends").insert({
      position_id: input.positionId,
      amount: Math.round(input.amount * 100) / 100,
      kind: input.kind,
      received_on: input.date,
    });
    if (error) throw error;
  }

  /** Fechamentos diários desde `since` (AAAA-MM-DD), agrupados por ativo. */
  async priceHistory(
    tickers: string[],
    since: string,
  ): Promise<Map<string, PricePoint[]>> {
    const history = new Map<string, PricePoint[]>();
    if (tickers.length === 0) return history;
    // O servidor devolve no máximo 1.000 linhas por vez: busca em páginas.
    const PAGE = 1000;
    for (let from = 0; from < 50 * PAGE; from += PAGE) {
      const { data, error } = await this.supabase
        .from("asset_prices")
        .select("ticker, price_date, close")
        .in("ticker", tickers)
        .gte("price_date", since)
        .order("price_date")
        .order("ticker")
        .range(from, from + PAGE - 1);
      if (error) throw error;
      for (const row of data ?? []) {
        const list = history.get(row.ticker) ?? [];
        list.push({ date: row.price_date, close: row.close });
        history.set(row.ticker, list);
      }
      if ((data ?? []).length < PAGE) break;
    }
    return history;
  }

  /** Nova posição da bolsa + o primeiro aporte. Devolve o id da posição. */
  /** Busca exata no catálogo, por código (usada na importação de extrato). */
  async getAssets(tickers: string[]): Promise<Map<string, AssetSearchResult>> {
    const result = new Map<string, AssetSearchResult>();
    if (tickers.length === 0) return result;
    const { data, error } = await this.supabase
      .from("assets")
      .select("ticker, name, asset_type, sub_type, sector, subsector")
      .in("ticker", tickers);
    if (error) throw error;
    const prices = await this.latestPrices((data ?? []).map((a) => a.ticker));
    for (const a of data ?? []) {
      const price = prices.get(a.ticker);
      result.set(a.ticker, {
        ticker: a.ticker,
        name: a.name,
        subType: a.sub_type,
        close: price?.close ?? null,
        priceDate: price?.price_date ?? null,
        mirror: mirrorForAsset(info(a)),
      });
    }
    return result;
  }

  /** Atualiza a quantidade (e o preço médio, se informado) vinda de um extrato. */
  async setQuantity(
    positionId: string,
    quantity: number,
    averagePrice: number | null,
  ): Promise<void> {
    const { error } = await this.supabase
      .from("positions")
      .update({
        quantity,
        source: "statement",
        ...(averagePrice !== null ? { average_price: averagePrice } : {}),
      })
      .eq("id", positionId);
    if (error) throw error;
  }

  async addMarket(input: {
    ticker: string;
    quantity: number;
    price: number;
    date: string;
    /** "statement" = veio de extrato importado (não conta como aporte). */
    source?: "manual" | "statement";
  }): Promise<string> {
    const { data, error } = await this.supabase
      .from("positions")
      .insert({
        kind: "market",
        ticker: input.ticker,
        quantity: input.quantity,
        average_price: input.price,
        source: input.source ?? "manual",
      })
      .select("id")
      .single();
    if (error) throw error;
    // Extrato importado mostra a posição atual, não um aporte novo: sem muda.
    if (input.source === "statement") return data.id;
    await this.insertContribution(
      data.id,
      input.date,
      input.quantity * input.price,
    );
    return data.id;
  }

  /** Nova posição de renda fixa (Tesouro, CDB...) + o primeiro aporte. */
  async addFixedIncome(input: {
    label: string;
    value: number;
    date: string;
    source?: "manual" | "statement";
  }): Promise<string> {
    const { data, error } = await this.supabase
      .from("positions")
      .insert({
        kind: "fixed_income",
        label: input.label,
        fixed_value: input.value,
        source: input.source ?? "manual",
      })
      .select("id")
      .single();
    if (error) throw error;
    if (input.source === "statement") return data.id;
    await this.insertContribution(data.id, input.date, input.value);
    return data.id;
  }

  /** Registra um novo aporte numa posição existente (atualiza quantidade/preço médio ou o valor). */
  async addContribution(
    position: PortfolioPosition,
    input: { quantity?: number; price?: number; amount?: number; date: string },
  ): Promise<void> {
    if (position.kind === "market") {
      const qty = input.quantity ?? 0;
      const price = input.price ?? 0;
      const currentQty = position.quantity ?? 0;
      const { error } = await this.supabase
        .from("positions")
        .update({
          quantity: currentQty + qty,
          average_price: newAveragePrice(
            currentQty,
            position.averagePrice ?? 0,
            qty,
            price,
          ),
        })
        .eq("id", position.id);
      if (error) throw error;
      await this.insertContribution(position.id, input.date, qty * price);
    } else {
      const amount = input.amount ?? 0;
      const { error } = await this.supabase
        .from("positions")
        .update({ fixed_value: (position.fixedValue ?? 0) + amount })
        .eq("id", position.id);
      if (error) throw error;
      await this.insertContribution(position.id, input.date, amount);
    }
  }

  /** Renda fixa: o jogador atualiza o valor atual (que muda com os juros). */
  async updateFixedValue(positionId: string, value: number): Promise<void> {
    const { error } = await this.supabase
      .from("positions")
      .update({ fixed_value: value })
      .eq("id", positionId);
    if (error) throw error;
  }

  /** Remove a posição; a construção ligada e os aportes saem junto (cascade). */
  async remove(positionId: string): Promise<void> {
    const { error } = await this.supabase
      .from("positions")
      .delete()
      .eq("id", positionId);
    if (error) throw error;
  }

  private async insertContribution(
    positionId: string,
    date: string,
    amount: number,
  ): Promise<void> {
    if (!(amount > 0)) return;
    const { error } = await this.supabase.from("contributions").insert({
      position_id: positionId,
      contributed_on: date,
      amount: Math.round(amount * 100) / 100,
    });
    if (error) throw error;
  }
}
