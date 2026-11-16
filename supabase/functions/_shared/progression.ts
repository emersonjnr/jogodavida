// Regras de progressão (PROMPT 6.3). Tudo aqui é COMPORTAMENTO, nunca valor em
// reais: quem aporta R$ 100 todo mês progride tanto quanto quem aporta R$ 10 mil.
// Para ajustar o ritmo do jogo, mude só estes números.

export const XP_RULES = {
  /** Cada mês diferente com pelo menos um aporte (constância). */
  contributionMonth: 100,
  /** Cada mês a mais na MAIOR sequência de meses seguidos com aporte. */
  streakMonth: 50,
  /** Cada setor diferente na cidade (diversificação). */
  sector: 150,
  /** Ter uma reserva de emergência (renda fixa no Cofre). */
  reserve: 200,
  /** Cada mês completo segurando uma posição (longo prazo)... */
  holdingMonth: 10,
  /** ...contando no máximo este número de meses por posição. */
  holdingMonthsCap: 24,
  /** Cada mês diferente com provento recebido (colheita). */
  harvestMonth: 30,
  /** Cada lição da Cora concluída (quiz aprovado). */
  lesson: 80,
} as const;

/** Pontos de "tempo de casa" por mês de conta, até o limite. */
export const TENURE_POINTS_PER_MONTH = 50;
export const TENURE_MONTHS_CAP = 36;

/** Nível máximo da cidade. */
export const MAX_CITY_LEVEL = 50;

/**
 * Pontos para chegar ao nível n: 150 × (n−1) × n ÷ 2.
 * Nível 2 = 150, 3 = 450, 4 = 900, 5 = 1.500, 6 = 2.250...
 * Cada nível pede um pouco mais que o anterior, sem ficar impossível.
 */
export function pointsForLevel(level: number): number {
  return (150 * (level - 1) * level) / 2;
}

/** Vagas de carreira secundária liberadas por nível da cidade. */
export const SECONDARY_CAREER_LEVELS = [4, 8, 12] as const;

/** Bônus de diversificação: enfeites que aparecem com N setores. */
export const DIVERSIFICATION_BONUSES = [
  { sectors: 3, slug: "plaza" },
  { sectors: 5, slug: "park" },
  { sectors: 7, slug: "statue" },
] as const;

export type BonusSlug = (typeof DIVERSIFICATION_BONUSES)[number]["slug"];

/** Queda mínima (do pico) para a conquista "atravessou uma queda". */
export const DROP_THRESHOLD = 0.1;

export const ACHIEVEMENTS = [
  "first_contribution",
  "emergency_reserve",
  "first_harvest",
  "diversified",
  "streak_6",
  "held_through_drop",
  "one_year",
  "scholar",
] as const;

export type AchievementId = (typeof ACHIEVEMENTS)[number];
