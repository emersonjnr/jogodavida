import { getBuildingType } from "@/config/buildings";
import { levelForValue } from "@/lib/growth/growth";
import { formatBRL, formatPctAbs } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { ExplainEvent } from "@/lib/mentor/rules";
import type {
  ContributionRecord,
  DividendRecord,
  PortfolioPosition,
} from "@/lib/portfolio/types";
import type { MessageKey } from "@/locales/pt-BR";

// Diário da cidade (PROMPT 6.5): explica O QUE aconteceu e POR QUÊ, com a
// metáfora da cidade. Função PURA: recebe dados e devolve as notícias.

export interface PricePoint {
  date: string;
  close: number;
}

export type JournalTone =
  "up" | "down" | "level" | "seed" | "harvest" | "achievement";

export interface JournalEntry {
  id: string;
  date: string;
  tone: JournalTone;
  buildingType: string;
  text: string;
  /** O que a Cora pode explicar (sem R$ nem ticker), se fizer sentido. */
  explain?: ExplainEvent;
}

export interface JournalInput {
  positions: readonly PortfolioPosition[];
  history: ReadonlyMap<string, readonly PricePoint[]>;
  contributions: readonly ContributionRecord[];
  dividends: readonly DividendRecord[];
  /** Notícias prontas vindas de fora (ex.: conquistas da Fase 4). */
  extra?: readonly JournalEntry[];
}

/** Variação mínima (fração) para virar notícia; abaixo disso é "semana tranquila". */
export const WEEKLY_THRESHOLD = 0.005;

const CROP_KEYS: Record<string, MessageKey> = {
  corn: "crop.corn",
  soy: "crop.soy",
  coffee: "crop.coffee",
  orange: "crop.orange",
};

const DIVIDEND_KEYS: Record<string, MessageKey> = {
  dividend: "dividend.kind.dividend",
  jcp: "dividend.kind.jcp",
  rent: "dividend.kind.rent",
  interest: "dividend.kind.interest",
};

/** "Fazenda de café (VGIA11)" ou "Casa (MXRF11)" ou "Cofre (Tesouro Selic)". */
export function placeName(p: PortfolioPosition): string {
  const building = t(getBuildingType(p.mirror.buildingType).nameKey);
  const crop = CROP_KEYS[p.mirror.variety];
  const what = crop ? t("journal.farmOf", { crop: t(crop) }) : building;
  return `${what} (${p.ticker ?? p.name})`;
}

function daysBefore(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/** Variação semanal: último fechamento contra o fechamento de ~7 dias antes. */
export function weeklyMove(
  points: readonly PricePoint[],
): { from: PricePoint; to: PricePoint } | null {
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const to = sorted.at(-1);
  if (!to) return null;
  const limit = daysBefore(to.date, 7);
  const from = [...sorted].reverse().find((p) => p.date <= limit) ?? sorted[0];
  if (!from || from.date === to.date || from.close <= 0) return null;
  return { from, to };
}

export function buildJournal(input: JournalInput): JournalEntry[] {
  const entries: JournalEntry[] = [];
  const byId = new Map(input.positions.map((p) => [p.id, p]));

  for (const p of input.positions) {
    if (p.kind !== "market" || !p.ticker) continue;
    const move = weeklyMove(input.history.get(p.ticker) ?? []);
    if (!move) continue;
    const change = move.to.close / move.from.close - 1;
    const place = placeName(p);
    const qty = p.quantity ?? 0;
    if (Math.abs(change) >= WEEKLY_THRESHOLD) {
      entries.push({
        id: `move-${p.id}-${move.to.date}`,
        date: move.to.date,
        tone: change >= 0 ? "up" : "down",
        buildingType: p.mirror.buildingType,
        text: t(change >= 0 ? "journal.grew" : "journal.shrank", {
          place,
          change: formatPctAbs(change),
        }),
        explain: {
          kind: change >= 0 ? "up" : "down",
          sector: p.mirror.career,
          building: p.mirror.buildingType,
          change,
        },
      });
    }
    const before = levelForValue(qty * move.from.close);
    const after = levelForValue(qty * move.to.close);
    if (before !== after && after > 0) {
      entries.push({
        id: `level-${p.id}-${move.to.date}`,
        date: move.to.date,
        tone: "level",
        buildingType: p.mirror.buildingType,
        text: t(after > before ? "journal.levelUp" : "journal.levelDown", {
          place,
          level: after,
        }),
        explain: {
          kind: after > before ? "level_up" : "level_down",
          sector: p.mirror.career,
          building: p.mirror.buildingType,
        },
      });
    }
  }

  for (const c of input.contributions) {
    const p = byId.get(c.positionId);
    if (!p) continue;
    entries.push({
      id: `seed-${c.id}`,
      date: c.date,
      tone: "seed",
      buildingType: "seedling",
      text: t("journal.contribution", {
        amount: formatBRL(c.amount),
        place: placeName(p),
      }),
    });
  }

  for (const d of input.dividends) {
    const p = byId.get(d.positionId);
    if (!p) continue;
    entries.push({
      id: `harvest-${d.id}`,
      date: d.date,
      tone: "harvest",
      buildingType: p.mirror.buildingType,
      text: t("journal.harvest", {
        place: placeName(p),
        amount: formatBRL(d.amount),
        kind: t(DIVIDEND_KEYS[d.kind] ?? "dividend.kind.dividend"),
      }),
      explain: {
        kind: "harvest",
        sector: p.mirror.career,
        building: p.mirror.buildingType,
        dividendKind: d.kind,
      },
    });
  }

  // Mais recentes primeiro; no mesmo dia, colheitas e níveis antes das oscilações.
  const order: Record<JournalTone, number> = {
    achievement: 0,
    harvest: 1,
    level: 2,
    seed: 3,
    up: 4,
    down: 4,
  };
  entries.push(...(input.extra ?? []));
  return entries.sort(
    (a, b) => b.date.localeCompare(a.date) || order[a.tone] - order[b.tone],
  );
}
