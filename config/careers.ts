import type { MessageKey } from "@/locales/pt-BR";

import { BUILDING_TYPES } from "./buildings";

// Carreiras do jogo (PROMPT, seção 5). Para adicionar uma carreira:
// 1) crie os textos em locales/pt-BR.ts; 2) adicione aqui;
// 3) quando a arte existir (game/art/buildings.ts), coloque o slug em `buildings`.

export type Risk = "low" | "medium" | "high";

export interface Career {
  slug: string;
  nameKey: MessageKey;
  descriptionKey: MessageKey;
  /** Construções que esta carreira desbloqueia (slugs de config/buildings.ts). */
  buildings: readonly string[];
  /** Evolução das construções (texto, ex.: "Horta → Milharal → ..."). */
  chainKey: MessageKey;
  /** Categorias de investimento ligadas (texto explicativo). */
  categoriesKey: MessageKey;
  /** Tags usadas para ligar ativos da B3 à carreira (Fase 3). */
  categoryTags: readonly string[];
  risk: Risk;
  yieldKey: MessageKey;
  dropKey: MessageKey;
  /** Sempre liberada para todos (reserva de emergência). */
  mandatory?: boolean;
  /** false = aparece como "em breve" (ainda sem arte/construções). */
  available: boolean;
}

export const CAREERS: readonly Career[] = [
  {
    slug: "saver",
    nameKey: "career.saver",
    descriptionKey: "career.saver.description",
    buildings: ["vault"],
    chainKey: "career.saver.chain",
    categoriesKey: "career.saver.categories",
    categoryTags: ["tesouro_selic", "cdb_liquidez", "fundo_di"],
    risk: "low",
    yieldKey: "career.saver.yield",
    dropKey: "career.saver.drop",
    mandatory: true,
    available: true,
  },
  {
    slug: "farmer",
    nameKey: "career.farmer",
    descriptionKey: "career.farmer.description",
    buildings: ["garden"],
    chainKey: "career.farmer.chain",
    categoriesKey: "career.farmer.categories",
    categoryTags: ["agro", "fiagro", "etf_agro"],
    risk: "medium",
    yieldKey: "career.farmer.yield",
    dropKey: "career.farmer.drop",
    available: true,
  },
  {
    slug: "builder",
    nameKey: "career.builder",
    descriptionKey: "career.builder.description",
    buildings: ["house"],
    chainKey: "career.builder.chain",
    categoriesKey: "career.builder.categories",
    categoryTags: [
      "fii_tijolo",
      "fii_papel",
      "fii_logistica",
      "fii_shopping",
      "fii_lajes",
    ],
    risk: "medium",
    yieldKey: "career.builder.yield",
    dropKey: "career.builder.drop",
    available: true,
  },
  {
    slug: "merchant",
    nameKey: "career.merchant",
    descriptionKey: "career.merchant.description",
    buildings: ["stall"],
    chainKey: "career.merchant.chain",
    categoriesKey: "career.merchant.categories",
    categoryTags: ["varejo", "consumo"],
    risk: "high",
    yieldKey: "career.merchant.yield",
    dropKey: "career.merchant.drop",
    available: true,
  },
  ...(
    [
      [
        "industrial",
        ["industria", "siderurgia", "papel_celulose", "commodities"],
        "high",
      ],
      ["energy", ["eletricas", "saneamento"], "medium"],
      ["banker", ["bancos", "seguradoras", "cdb", "lci_lca"], "medium"],
      ["tech", ["etf_internacional", "bdr", "tecnologia"], "high"],
      ["logistics", ["logistica", "rodovias", "portos"], "medium"],
      ["health", ["saude"], "medium"],
      ["retiree", ["tesouro_ipca", "previdencia"], "low"],
    ] as const
  ).map(([slug, tags, risk]): Career => ({
    slug,
    nameKey: `career.${slug}`,
    descriptionKey: `career.${slug}.description`,
    buildings: [],
    chainKey: `career.${slug}.chain`,
    categoriesKey: `career.${slug}.categories`,
    categoryTags: tags,
    risk,
    yieldKey: `career.${slug}.yield`,
    dropKey: `career.${slug}.drop`,
    available: false,
  })),
];

const BY_SLUG = new Map(CAREERS.map((c) => [c.slug, c]));

export function getCareer(slug: string | null | undefined): Career | undefined {
  return slug ? BY_SLUG.get(slug) : undefined;
}

/** Carreiras que o jogador pode escolher como principal (a obrigatória já vem de brinde). */
export function choosableCareers(): Career[] {
  return CAREERS.filter((c) => !c.mandatory);
}

export function isChoosableCareer(slug: string): boolean {
  const career = getCareer(slug);
  return Boolean(career && career.available && !career.mandatory);
}

/**
 * Construções liberadas na paleta: as das carreiras obrigatórias,
 * as da carreira principal, as das secundárias e todos os enfeites.
 */
export function unlockedBuildingSlugs(
  mainCareer: string | null,
  secondary: readonly string[] = [],
): string[] {
  const careers = CAREERS.filter(
    (c) => c.mandatory || c.slug === mainCareer || secondary.includes(c.slug),
  );
  const fromCareers = careers.flatMap((c) => c.buildings);
  const decor = BUILDING_TYPES.filter(
    (t) => t.kind === "decor" && !t.virtual,
  ).map((t) => t.slug);
  return [...new Set([...fromCareers, ...decor])];
}
