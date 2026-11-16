// Parâmetros da SIMULAÇÃO de mercado (valores fictícios, só para demonstrar o jogo).
// Na Fase 3, o contador passa a usar os investimentos reais do jogador e as
// cotações da B3 (brapi.dev), e estas faixas viram as faixas de nível por valor investido.

/** Valor de exemplo (R$) de uma construção em cada nível (índice 0 = nível 1). */
export const DEMO_VALUE_BY_LEVEL = [500, 2_000, 8_000, 25_000, 80_000] as const;

export interface MarketProfile {
  /** Tendência média por pregão (0.0004 = +0,04%). */
  drift: number;
  /** Tamanho típico da oscilação por pregão (0.015 = 1,5%). */
  volatility: number;
}

/**
 * Perfil de oscilação por tipo de construção, imitando a categoria ligada:
 * cofre ≈ Tesouro Selic (quase não oscila), fazenda ≈ agro, casa ≈ FIIs,
 * comércio ≈ ações de varejo (oscila mais).
 */
export const DEMO_MARKET: Readonly<Record<string, MarketProfile>> = {
  vault: { drift: 0.0004, volatility: 0.0002 },
  garden: { drift: 0.0004, volatility: 0.014 },
  house: { drift: 0.0003, volatility: 0.008 },
  stall: { drift: 0.0002, volatility: 0.018 },
};

/** A cada quantos milissegundos acontece um "pregão" simulado. */
export const DEMO_TICK_MS = 5_000;
