import { describe, expect, it } from "vitest";

import { t } from "./index";

describe("t (translation helper)", () => {
  it("returns the Portuguese text for a key", () => {
    expect(t("disclaimer.text")).toContain("não constitui recomendação");
  });

  it("falls back to Portuguese for an unknown locale", () => {
    expect(t("disclaimer.text", "xx")).toBe(t("disclaimer.text"));
  });
});
