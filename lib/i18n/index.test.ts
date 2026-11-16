import { describe, expect, it } from "vitest";

import { t } from "./index";

describe("t (translation helper)", () => {
  it("returns the Portuguese text for a key", () => {
    expect(t("disclaimer.text")).toContain("não constitui recomendação");
  });

  it("falls back to Portuguese for an unknown locale", () => {
    expect(t("disclaimer.text", undefined, "xx")).toBe(t("disclaimer.text"));
  });

  it("fills in parameters", () => {
    expect(t("city.count.other", { count: 3 })).toBe("3 construções");
    expect(t("city.selected.level", { level: 2, max: 5 })).toBe("Nível 2 de 5");
  });
});
