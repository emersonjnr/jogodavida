import { describe, expect, it } from "vitest";

import { CROPS, mirrorForAsset } from "./classify";

const base = { subType: null, sector: null, subsector: null };

describe("mirrorForAsset", () => {
  it("turns agro assets into farms with a stable crop", () => {
    const fiagro = mirrorForAsset({
      ...base,
      ticker: "VGIA11",
      assetType: "fund",
      subType: "fi-agro",
    });
    expect(fiagro).toMatchObject({ buildingType: "garden", career: "farmer" });
    expect(CROPS).toContain(fiagro.variety);
    // Mesmo ativo, mesma variedade.
    expect(
      mirrorForAsset({
        ...base,
        ticker: "VGIA11",
        assetType: "fund",
        subType: "fi-agro",
      }).variety,
    ).toBe(fiagro.variety);

    const stock = mirrorForAsset({
      ...base,
      ticker: "TTEN3",
      assetType: "stock",
      subType: "stock",
      subsector: "Agricultura",
    });
    expect(stock.buildingType).toBe("garden");
  });

  it("maps FIIs to houses, ETFs to groves and retail to shops", () => {
    expect(
      mirrorForAsset({
        ...base,
        ticker: "MXRF11",
        assetType: "fund",
        subType: "fii",
      }).buildingType,
    ).toBe("house");
    expect(
      mirrorForAsset({
        ...base,
        ticker: "BOVA11",
        assetType: "fund",
        subType: "etf",
      }).buildingType,
    ).toBe("grove");
    expect(
      mirrorForAsset({
        ...base,
        ticker: "MGLU3",
        assetType: "stock",
        subType: "stock",
        sector: "Retail Trade",
      }),
    ).toMatchObject({ buildingType: "stall", career: "merchant" });
  });

  it("maps other sectors to offices of the matching career", () => {
    expect(
      mirrorForAsset({
        ...base,
        ticker: "ITUB4",
        assetType: "stock",
        subType: "stock",
        sector: "Finance",
      }),
    ).toMatchObject({ buildingType: "office", career: "banker" });
    expect(
      mirrorForAsset({
        ...base,
        ticker: "XXXX3",
        assetType: "stock",
        subType: "stock",
        sector: "Something New",
      }),
    ).toMatchObject({ buildingType: "office", career: "industrial" });
  });
});
