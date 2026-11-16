"use client";

import { useEffect, useRef, useState } from "react";

import { isInvestment } from "@/config/buildings";
import { DEMO_MARKET, DEMO_TICK_MS } from "@/config/wealth";
import type { CityPulse } from "@/game/types";
import type { PlacedBuilding } from "@/lib/city/types";
import { formatPct } from "@/lib/format";
import { nextFactor, relativeChange, totalValue } from "@/lib/wealth/simulate";

// Mercado SIMULADO: a cada "pregão" (DEMO_TICK_MS), cada construção de
// investimento sobe ou desce um pouco, conforme o perfil do tipo (config/wealth.ts).
// Na Fase 3, isto é substituído pelas cotações reais dos ativos do jogador.

export interface DemoMarket {
  total: number;
  /** Variação do patrimônio no último pregão (fração). */
  lastChange: number;
  factors: ReadonlyMap<string, number>;
  changes: ReadonlyMap<string, number>;
}

interface MarketState {
  factors: ReadonlyMap<string, number>;
  changes: ReadonlyMap<string, number>;
  lastChange: number;
}

/** Quantas construções mostram o "+x%" flutuando a cada pregão (para não poluir a tela). */
const PULSES_PER_TICK = 3;

export function useDemoMarket(
  buildings: readonly PlacedBuilding[],
  onPulse: (events: CityPulse[]) => void,
  /** false = não simula (o jogador já tem carteira real). */
  enabled = true,
): DemoMarket {
  const [state, setState] = useState<MarketState>({
    factors: new Map(),
    changes: new Map(),
    lastChange: 0,
  });
  // Refs: o temporizador precisa sempre da versão mais nova, sem reiniciar.
  const buildingsRef = useRef(buildings);
  const onPulseRef = useRef(onPulse);
  const factorsRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    buildingsRef.current = buildings;
    onPulseRef.current = onPulse;
  });

  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => {
      const holdings = buildingsRef.current.filter((b) => isInvestment(b.type));
      const factors = factorsRef.current;
      const before = totalValue(holdings, factors);
      const changes = new Map<string, number>();
      for (const h of holdings) {
        const profile = DEMO_MARKET[h.type];
        if (!profile) continue;
        const prev = factors.get(h.id) ?? 1;
        const next = nextFactor(prev, profile, Math.random);
        factors.set(h.id, next);
        changes.set(h.id, next / prev - 1);
      }
      const after = totalValue(holdings, factors);
      setState({
        factors: new Map(factors),
        changes,
        lastChange: relativeChange(before, after),
      });

      const shuffled = [...changes.entries()].sort(() => Math.random() - 0.5);
      onPulseRef.current(
        shuffled.slice(0, PULSES_PER_TICK).map(([id, change]) => ({
          id,
          text: formatPct(change),
          positive: change >= 0,
        })),
      );
    }, DEMO_TICK_MS);
    return () => clearInterval(timer);
  }, [enabled]);

  const holdings = buildings.filter((b) => isInvestment(b.type));
  return {
    total: totalValue(holdings, state.factors),
    lastChange: state.lastChange,
    factors: state.factors,
    changes: state.changes,
  };
}
