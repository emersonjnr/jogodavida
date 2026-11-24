import { footprintOf } from "@/config/buildings";
import {
  artStage,
  densityForQuantity,
  levelForValue,
} from "@/lib/growth/growth";
import type { CityLayout, PlacedBuilding } from "@/lib/city/types";
import type { Mirror } from "@/lib/market-data/classify";
import type {
  ContributionRecord,
  DividendRecord,
  PortfolioPosition,
} from "@/lib/portfolio/types";
import { positionValue, seedlingExtras } from "@/lib/portfolio/valuation";
import { t } from "@/lib/i18n";
import { bonusExtras } from "@/lib/scoring/bonus";
import type { Progress } from "@/lib/scoring/progress";
import { progressFor } from "@/lib/scoring/session";
import type { MessageKey } from "@/locales/pt-BR";

// Modo demonstração: a história FICTÍCIA da Ana, que investe R$ 400 por mês
// durante 24 meses. Tudo aqui é inventado e determinístico (sem sorteio):
// a mesma história sempre dá a mesma cidade. Não usa ativos reais nem códigos
// de negociação, para não parecer recomendação (PROMPT, regra 1).

export const DEMO_MONTHS = 24;
export const DEMO_MONTHLY = 400;

/** Mês 1 da história (só para as datas internas: a tela mostra "Mês N"). */
const START = { year: 2024, month: 11 };

type HoldingId = "reserve" | "fii" | "etf" | "retail" | "agro" | "energy";

interface Holding {
  id: HoldingId;
  nameKey: MessageKey;
  kind: PortfolioPosition["kind"];
  mirror: Mirror;
  x: number;
  y: number;
  /** Sensibilidade ao "mercado" da história (renda fixa: 0). */
  beta: number;
  /** Rendimento distribuído por mês, como fração do valor. */
  yield: number;
  dividendKind: DividendRecord["kind"];
}

const HOLDINGS: readonly Holding[] = [
  {
    id: "reserve",
    nameKey: "demo.asset.reserve",
    kind: "fixed_income",
    mirror: { buildingType: "vault", career: "saver", variety: "vault" },
    x: 8,
    y: 8,
    beta: 0,
    yield: 0,
    dividendKind: "interest",
  },
  {
    id: "fii",
    nameKey: "demo.asset.fii",
    kind: "market",
    mirror: { buildingType: "house", career: "builder", variety: "demo-fii" },
    x: 11,
    y: 8,
    beta: 0.6,
    yield: 0.008,
    dividendKind: "rent",
  },
  {
    id: "etf",
    nameKey: "demo.asset.etf",
    kind: "market",
    mirror: { buildingType: "grove", career: "tech", variety: "demo-etf" },
    x: 11,
    y: 11,
    beta: 1,
    yield: 0,
    dividendKind: "dividend",
  },
  {
    id: "retail",
    nameKey: "demo.asset.retail",
    kind: "market",
    mirror: {
      buildingType: "stall",
      career: "merchant",
      variety: "demo-retail",
    },
    x: 7,
    y: 11,
    beta: 1.3,
    yield: 0,
    dividendKind: "dividend",
  },
  {
    id: "agro",
    nameKey: "demo.asset.agro",
    kind: "market",
    mirror: { buildingType: "garden", career: "farmer", variety: "coffee" },
    x: 6,
    y: 6,
    beta: 0.5,
    yield: 0.01,
    dividendKind: "dividend",
  },
  {
    id: "energy",
    nameKey: "demo.asset.energy",
    kind: "market",
    mirror: { buildingType: "office", career: "energy", variety: "glass" },
    x: 12,
    y: 8,
    beta: 0.8,
    yield: 0,
    dividendKind: "dividend",
  },
];

/** Como os R$ 400 do mês são divididos (soma sempre 400). */
export function allocation(month: number): Partial<Record<HoldingId, number>> {
  if (month <= 6) return { reserve: 400 };
  if (month <= 9) return { reserve: 100, fii: 300 };
  if (month <= 12) return { reserve: 100, fii: 150, etf: 150 };
  if (month <= 18) return { reserve: 100, fii: 100, etf: 100, retail: 100 };
  return { reserve: 100, fii: 75, etf: 75, retail: 50, agro: 50, energy: 50 };
}

/** Variação do "mercado" no mês: alta lenta, uma queda forte no mês 15 e a volta. */
export function marketMove(month: number): number {
  const shocks: Record<number, number> = {
    14: -0.02,
    15: -0.12,
    16: -0.03,
    17: 0.05,
    18: 0.06,
  };
  return shocks[month] ?? 0.007 + 0.006 * Math.sin(month * 1.7);
}

/** Juros da renda fixa por mês (fictício). */
const FIXED_RATE = 0.008;
/** Preço inicial de cada cota (só para contar cotas e desenhar a densidade). */
const START_PRICE = 10;

/** Data interna (AAAA-MM-DD) do dia 5 do mês N da história. */
export function demoDate(month: number, day = 5): string {
  const index = START.month - 1 + (month - 1);
  const year = START.year + Math.floor(index / 12);
  const m = (index % 12) + 1;
  return `${year}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Momentos da história com explicação da Cora (o mês em que aparecem). */
export const DEMO_BEATS = [1, 3, 6, 7, 9, 10, 13, 15, 17, 19, 24] as const;
export type DemoBeat = (typeof DEMO_BEATS)[number];

/** O momento da história que vale para o mês (o último que já aconteceu). */
export function beatFor(month: number): DemoBeat {
  let beat: DemoBeat = DEMO_BEATS[0];
  for (const b of DEMO_BEATS) if (b <= month) beat = b;
  return beat;
}

export type DemoWeather = "sunny" | "storm" | "clearing";

export function weatherFor(month: number): DemoWeather {
  if (month === 15 || month === 16) return "storm";
  if (month === 14 || month === 17) return "clearing";
  return "sunny";
}

export interface DemoFrame {
  month: number;
  date: string;
  positions: PortfolioPosition[];
  contributions: ContributionRecord[];
  dividends: DividendRecord[];
  layout: CityLayout;
  extras: PlacedBuilding[];
  /** Valor de cada construção no fim do mês. */
  values: ReadonlyMap<string, number>;
  /** Variação de preço do mês, por construção (só renda variável). */
  changes: ReadonlyMap<string, number>;
  /** Rendimentos do mês, por construção. */
  harvests: ReadonlyMap<string, number>;
  total: number;
  invested: number;
  /** Variação do patrimônio no mês, sem contar o aporte. */
  monthChange: number;
  progress: Progress;
  weather: DemoWeather;
  beat: DemoBeat;
}

/** Ruas e árvores fixas, para a cidade da Ana parecer uma cidade. */
function scenery(): PlacedBuilding[] {
  const items: PlacedBuilding[] = [];
  for (let i = 4; i <= 15; i++) {
    items.push({ id: `road-h-${i}`, type: "road", x: i, y: 10, level: 1 });
    if (i !== 10)
      items.push({ id: `road-v-${i}`, type: "road", x: 10, y: i, level: 1 });
  }
  const trees = [
    [4, 4],
    [15, 4],
    [4, 15],
    [15, 15],
    [14, 12],
    [5, 12],
    [13, 6],
    [8, 13],
  ] as const;
  for (const [x, y] of trees)
    items.push({ id: `tree-${x}-${y}`, type: "tree", x, y, level: 1 });
  return items;
}

interface HoldingState {
  value: number;
  price: number;
  units: number;
  invested: number;
  since: number | null;
}

/** A cidade da Ana no fim do mês `month` (1 a 24). Pura e determinística. */
export function demoFrame(month: number): DemoFrame {
  const last = Math.min(DEMO_MONTHS, Math.max(1, Math.round(month)));
  const state = new Map<HoldingId, HoldingState>(
    HOLDINGS.map((h) => [
      h.id,
      { value: 0, price: START_PRICE, units: 0, invested: 0, since: null },
    ]),
  );
  const contributions: ContributionRecord[] = [];
  const dividends: DividendRecord[] = [];
  const changes = new Map<string, number>();
  const harvests = new Map<string, number>();
  let before = 0;
  let contributed = 0;

  for (let m = 1; m <= last; m++) {
    const move = marketMove(m);
    if (m === last) {
      before = [...state.values()].reduce((s, h) => s + h.value, 0);
      contributed = 0;
    }
    const alloc = allocation(m);
    for (const h of HOLDINGS) {
      const s = state.get(h.id)!;
      const r = h.kind === "fixed_income" ? FIXED_RATE : move * h.beta;
      s.value *= 1 + r;
      s.price *= 1 + r;
      if (m === last && s.units > 0 && h.kind === "market")
        changes.set(h.id, r);
      // Rendimento do mês sobre o que já existia (não é reinvestido aqui).
      if (h.yield > 0 && s.value > 0) {
        const amount = Math.round(s.value * h.yield * 100) / 100;
        dividends.push({
          id: `div-${h.id}-${m}`,
          positionId: h.id,
          date: demoDate(m, 20),
          amount,
          kind: h.dividendKind,
        });
        if (m === last) harvests.set(h.id, amount);
      }
      const amount = alloc[h.id] ?? 0;
      if (amount > 0) {
        s.value += amount;
        s.invested += amount;
        s.units += amount / s.price;
        s.since ??= m;
        contributions.push({
          id: `c-${h.id}-${m}`,
          positionId: h.id,
          date: demoDate(m),
          amount,
        });
        if (m === last) contributed += amount;
      }
    }
  }

  const positions: PortfolioPosition[] = [];
  const values = new Map<string, number>();
  const buildings: PlacedBuilding[] = [];
  for (const h of HOLDINGS) {
    const s = state.get(h.id)!;
    if (s.since === null) continue;
    const market = h.kind === "market";
    const position: PortfolioPosition = {
      id: h.id,
      kind: h.kind,
      ticker: null,
      name: t(h.nameKey),
      quantity: market ? s.units : null,
      averagePrice: market ? s.invested / s.units : null,
      fixedValue: market ? null : s.value,
      close: market ? s.price : null,
      changePct: market ? (changes.get(h.id) ?? 0) * 100 : null,
      priceDate: demoDate(last, 28),
      mirror: h.mirror,
      createdAt: `${demoDate(s.since)}T12:00:00Z`,
    };
    positions.push(position);
    const value = positionValue(position);
    values.set(h.id, value);
    buildings.push({
      id: h.id,
      type: h.mirror.buildingType,
      x: h.x,
      y: h.y,
      level: artStage(levelForValue(value)),
      variety: h.mirror.variety,
      density: market ? densityForQuantity(s.units) : 1,
      positionId: h.id,
    });
  }

  const layout: CityLayout = {
    size: 20,
    buildings: [...scenery(), ...buildings],
  };
  const total = [...values.values()].reduce((s, v) => s + v, 0);
  const invested = contributions.reduce((s, c) => s + c.amount, 0);
  const date = demoDate(last, 28);
  const progress = progressFor({
    positions,
    contributions,
    dividends,
    accountCreatedAt: `${demoDate(1, 1)}T12:00:00Z`,
    today: date,
  });
  const seedlings = seedlingExtras(contributions, layout, footprintOf);
  const extras = [
    ...seedlings,
    ...bonusExtras(progress.bonuses, layout, seedlings, footprintOf),
  ];
  const grown = total - contributed;

  return {
    month: last,
    date,
    positions,
    contributions,
    dividends,
    layout,
    extras,
    values,
    changes,
    harvests,
    total,
    invested,
    monthChange: before > 0 ? grown / before - 1 : 0,
    progress,
    weather: weatherFor(last),
    beat: beatFor(last),
  };
}
