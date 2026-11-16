import { LESSONS } from "./lessons.ts";
import {
  ACHIEVEMENTS,
  DIVERSIFICATION_BONUSES,
  DROP_THRESHOLD,
  MAX_CITY_LEVEL,
  pointsForLevel,
  SECONDARY_CAREER_LEVELS,
  TENURE_MONTHS_CAP,
  TENURE_POINTS_PER_MONTH,
  XP_RULES,
  type AchievementId,
  type BonusSlug,
} from "./progression.ts";

// Progressão do jogador: XP, nível da cidade, conquistas e bônus.
//
// Função PURA e DERIVADA: tudo é recalculado a partir dos dados que o jogador
// já registrou (posições, aportes, proventos e histórico de preços). Nada de
// XP "guardado" que possa ficar errado: se o jogador corrige um aporte, o XP
// se corrige junto. E nenhum cálculo usa valor em reais (PROMPT 6.3).

export interface ProgressPosition {
  id: string;
  /** Setor da cidade (a carreira do espelho: farmer, builder, saver...). */
  sector: string;
  ticker: string | null;
  /** Quantidade atual (null em renda fixa). */
  quantity: number | null;
  /** Data (AAAA-MM-DD) em que passou a ser do jogador. */
  since: string;
}

export interface ProgressInput {
  /** Hoje (AAAA-MM-DD). */
  today: string;
  /** Criação da conta (AAAA-MM-DD), se conhecida. */
  accountSince: string | null;
  positions: readonly ProgressPosition[];
  contributions: readonly { positionId: string; date: string }[];
  dividends: readonly { positionId: string; date: string }[];
  /** Fechamentos por ticker, em qualquer ordem (opcional). */
  history?: ReadonlyMap<string, readonly { date: string; close: number }[]>;
  /** Lições da Cora concluídas (opcional). */
  lessons?: readonly { slug: string; date: string }[];
}

export type XpSource =
  | "contributionMonth"
  | "streak"
  | "sector"
  | "reserve"
  | "holding"
  | "harvest"
  | "lesson";

export interface XpItem {
  source: XpSource;
  /** Quantas vezes a regra contou (meses, setores...). */
  count: number;
  xp: number;
}

export interface Achievement {
  id: AchievementId;
  /** Data em que foi conquistada, ou null se ainda não. */
  unlockedOn: string | null;
}

export interface Progress {
  xp: number;
  items: XpItem[];
  /** Quantas lições diferentes foram concluídas. */
  lessonsDone: number;
  sectors: string[];
  longestStreak: number;
  /** Meses seguidos com aporte até agora (o mês atual ainda está aberto). */
  currentStreak: number;
  tenureMonths: number;
  tenurePoints: number;
  /** XP + tempo de casa: é o que define o nível. */
  points: number;
  level: number;
  /** Pontos onde o nível atual começou e onde começa o próximo. */
  levelFrom: number;
  levelTo: number;
  achievements: Achievement[];
  bonuses: BonusSlug[];
  secondarySlots: number;
}

/** "2026-03" → número de meses desde o ano 0 (para contar meses seguidos). */
function monthIndex(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return (y ?? 0) * 12 + (m ?? 1) - 1;
}

/** Meses completos entre duas datas AAAA-MM-DD. */
export function fullMonthsBetween(from: string, to: string): number {
  const months = monthIndex(to.slice(0, 7)) - monthIndex(from.slice(0, 7));
  const dayFrom = Number(from.slice(8, 10));
  const dayTo = Number(to.slice(8, 10));
  return Math.max(0, months - (dayTo < dayFrom ? 1 : 0));
}

/** Maior sequência de meses seguidos, e o mês em que ela chegou a `target`. */
export function streaks(
  months: readonly string[],
  target: number,
): { longest: number; reachedOn: string | null } {
  const sorted = [...new Set(months)].sort();
  let longest = 0;
  let current = 0;
  let previous: number | null = null;
  let reachedOn: string | null = null;
  for (const month of sorted) {
    const index = monthIndex(month);
    current = previous !== null && index === previous + 1 ? current + 1 : 1;
    previous = index;
    longest = Math.max(longest, current);
    if (current >= target && !reachedOn) reachedOn = month;
  }
  return { longest, reachedOn };
}

/**
 * Primeiro dia em que o preço ficou `threshold` abaixo do maior preço
 * anterior (contando só a partir de `since`). null = nunca caiu tanto.
 */
export function firstDrawdown(
  history: readonly { date: string; close: number }[],
  since: string,
  threshold = DROP_THRESHOLD,
): string | null {
  let peak = 0;
  for (const point of [...history].sort((a, b) =>
    a.date.localeCompare(b.date),
  )) {
    if (point.date < since || point.close <= 0) continue;
    peak = Math.max(peak, point.close);
    if (point.close <= peak * (1 - threshold)) return point.date;
  }
  return null;
}

/**
 * Sequência ATUAL de meses seguidos com aporte. Se ainda não houve aporte
 * neste mês, a sequência que terminou no mês passado continua valendo
 * (o jogador ainda tem até o fim do mês).
 */
export function currentStreak(
  months: readonly string[],
  today: string,
): number {
  const set = new Set(months.map((m) => monthIndex(m)));
  let index = monthIndex(today.slice(0, 7));
  if (!set.has(index)) index -= 1;
  let streak = 0;
  while (set.has(index)) {
    streak++;
    index--;
  }
  return streak;
}

export function levelForPoints(points: number): number {
  let level = 1;
  while (level < MAX_CITY_LEVEL && points >= pointsForLevel(level + 1)) level++;
  return level;
}

const earliest = (dates: readonly (string | null)[]): string | null =>
  dates
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(0) ?? null;

export function computeProgress(input: ProgressInput): Progress {
  const { today, positions, contributions, dividends } = input;

  // ---- constância ----
  const contributionMonths = [
    ...new Set(contributions.map((c) => c.date.slice(0, 7))),
  ];
  const streak = streaks(contributionMonths, 6);

  // ---- diversificação: setor de cada posição, na ordem em que chegou ----
  const bySince = [...positions].sort((a, b) => a.since.localeCompare(b.since));
  const sectorSince = new Map<string, string>();
  for (const p of bySince)
    if (!sectorSince.has(p.sector)) sectorSince.set(p.sector, p.since);
  const sectors = [...sectorSince.keys()];

  // ---- reserva de emergência ----
  const reserve = bySince.find((p) => p.sector === "saver");

  // ---- longo prazo ----
  const holdingMonths = positions.reduce(
    (sum, p) =>
      sum +
      Math.min(XP_RULES.holdingMonthsCap, fullMonthsBetween(p.since, today)),
    0,
  );

  // ---- colheitas ----
  const harvestMonths = new Set(dividends.map((d) => d.date.slice(0, 7))).size;

  // ---- lições (só as que existem, cada uma conta uma vez) ----
  const lessonDone = new Map<string, string>();
  for (const l of input.lessons ?? []) {
    if (!LESSONS.some((x) => x.slug === l.slug)) continue;
    const before = lessonDone.get(l.slug);
    if (!before || l.date < before) lessonDone.set(l.slug, l.date);
  }

  const items: XpItem[] = [
    {
      source: "contributionMonth",
      count: contributionMonths.length,
      xp: contributionMonths.length * XP_RULES.contributionMonth,
    },
    {
      source: "streak",
      count: Math.max(0, streak.longest - 1),
      xp: Math.max(0, streak.longest - 1) * XP_RULES.streakMonth,
    },
    {
      source: "sector",
      count: sectors.length,
      xp: sectors.length * XP_RULES.sector,
    },
    {
      source: "reserve",
      count: reserve ? 1 : 0,
      xp: reserve ? XP_RULES.reserve : 0,
    },
    {
      source: "holding",
      count: holdingMonths,
      xp: holdingMonths * XP_RULES.holdingMonth,
    },
    {
      source: "harvest",
      count: harvestMonths,
      xp: harvestMonths * XP_RULES.harvestMonth,
    },
    {
      source: "lesson",
      count: lessonDone.size,
      xp: lessonDone.size * XP_RULES.lesson,
    },
  ];
  const xp = items.reduce((sum, i) => sum + i.xp, 0);

  // ---- tempo de casa e nível ----
  const accountSince =
    input.accountSince ?? earliest(positions.map((p) => p.since));
  const tenureMonths = accountSince
    ? fullMonthsBetween(accountSince, today)
    : 0;
  const tenurePoints =
    Math.min(TENURE_MONTHS_CAP, tenureMonths) * TENURE_POINTS_PER_MONTH;
  const points = xp + tenurePoints;
  const level = levelForPoints(points);

  // ---- conquistas ----
  const thirdSector = [...sectorSince.values()].sort()[2] ?? null;
  const drops = positions
    .filter((p) => p.ticker && (p.quantity ?? 0) > 0)
    .map((p) => firstDrawdown(input.history?.get(p.ticker!) ?? [], p.since));
  const unlocked: Record<AchievementId, string | null> = {
    first_contribution: earliest(contributions.map((c) => c.date)),
    emergency_reserve: reserve?.since ?? null,
    first_harvest: earliest(dividends.map((d) => d.date)),
    diversified: thirdSector,
    streak_6: streak.reachedOn ? `${streak.reachedOn}-01` : null,
    held_through_drop: earliest(drops),
    one_year:
      accountSince && tenureMonths >= 12 ? addMonths(accountSince, 12) : null,
    scholar:
      lessonDone.size === LESSONS.length
        ? ([...lessonDone.values()].sort().at(-1) ?? null)
        : null,
  };

  return {
    xp,
    items,
    lessonsDone: lessonDone.size,
    sectors,
    longestStreak: streak.longest,
    currentStreak: currentStreak(contributionMonths, today),
    tenureMonths,
    tenurePoints,
    points,
    level,
    levelFrom: pointsForLevel(level),
    levelTo: pointsForLevel(level + 1),
    achievements: ACHIEVEMENTS.map((id) => ({ id, unlockedOn: unlocked[id] })),
    bonuses: DIVERSIFICATION_BONUSES.filter(
      (b) => sectors.length >= b.sectors,
    ).map((b) => b.slug),
    secondarySlots: SECONDARY_CAREER_LEVELS.filter((l) => level >= l).length,
  };
}

function addMonths(date: string, months: number): string {
  const index = monthIndex(date.slice(0, 7)) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return `${y}-${String(m).padStart(2, "0")}${date.slice(7, 10)}`;
}

/**
 * Desde quando cada posição é do jogador: a data do primeiro aporte (que ele
 * informa) ou, sem aportes, o dia em que ela foi registrada no jogo.
 * Usado pelo app e pelo servidor, para os dois calcularem igual.
 */
export function sinceDates(
  positions: readonly { id: string; createdAt: string }[],
  contributions: readonly { positionId: string; date: string }[],
): Map<string, string> {
  const first = new Map<string, string>();
  for (const c of contributions) {
    const current = first.get(c.positionId);
    if (!current || c.date < current) first.set(c.positionId, c.date);
  }
  return new Map(
    positions.map((p) => {
      const created = p.createdAt.slice(0, 10);
      const contributed = first.get(p.id);
      return [
        p.id,
        contributed && contributed < created ? contributed : created,
      ];
    }),
  );
}
