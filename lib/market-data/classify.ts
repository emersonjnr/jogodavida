import { hashString } from "@/lib/city/hash";

// Espelho ativo → cidade (decisão 020). Função PURA: recebe os dados do ativo
// (tipo, setor e subsetor vindos da brapi) e diz em que construção ele vira,
// a qual carreira pertence e qual variedade usar (ex.: café, soja, laranja).
// O mesmo ativo SEMPRE vira a mesma variedade.

export interface AssetInfo {
  ticker: string;
  assetType: string;
  subType: string | null;
  sector: string | null;
  subsector: string | null;
}

export interface Mirror {
  buildingType: string;
  career: string;
  variety: string;
}

export const CROPS = ["corn", "soy", "coffee", "orange"] as const;
export const OFFICE_STYLES = ["glass", "brick", "stone"] as const;

const CONSUMER_SECTORS = new Set([
  "Retail Trade",
  "Consumer Non-Durables",
  "Consumer Services",
  "Consumer Durables",
  "Distribution Services",
]);

const SECTOR_CAREER: Record<string, string> = {
  Finance: "banker",
  Utilities: "energy",
  "Energy Minerals": "industrial",
  "Non-Energy Minerals": "industrial",
  "Process Industries": "industrial",
  "Producer Manufacturing": "industrial",
  "Industrial Services": "industrial",
  "Technology Services": "tech",
  "Electronic Technology": "tech",
  Communications: "tech",
  Transportation: "logistics",
  "Health Services": "health",
  "Health Technology": "health",
};

const AGRO_SUBSECTOR =
  /agric|agropec|a[çc][uú]car|carnes|gr[ãa]os|alimentos diversos/i;

function pick<T>(list: readonly T[], ticker: string): T {
  return list[hashString(ticker) % list.length]!;
}

export function mirrorForAsset(asset: AssetInfo): Mirror {
  const { ticker, assetType, subType, sector, subsector } = asset;
  const crop = pick(CROPS, ticker);

  if (
    subType === "fi-agro" ||
    (assetType === "stock" && subsector && AGRO_SUBSECTOR.test(subsector))
  ) {
    return { buildingType: "garden", career: "farmer", variety: crop };
  }
  if (subType === "fii")
    return { buildingType: "house", career: "builder", variety: ticker };
  if (subType === "etf")
    return { buildingType: "grove", career: "tech", variety: ticker };
  if (subType === "fi-infra") {
    return {
      buildingType: "office",
      career: "energy",
      variety: pick(OFFICE_STYLES, ticker),
    };
  }
  if (assetType === "bdr") {
    return {
      buildingType: "office",
      career: "tech",
      variety: pick(OFFICE_STYLES, ticker),
    };
  }
  if (sector && CONSUMER_SECTORS.has(sector)) {
    return { buildingType: "stall", career: "merchant", variety: ticker };
  }
  return {
    buildingType: "office",
    career: (sector && SECTOR_CAREER[sector]) ?? "industrial",
    variety: pick(OFFICE_STYLES, ticker),
  };
}

/** Renda fixa (Tesouro, CDB...) vira sempre o Cofre do Poupador. */
export const FIXED_INCOME_MIRROR: Mirror = {
  buildingType: "vault",
  career: "saver",
  variety: "vault",
};
