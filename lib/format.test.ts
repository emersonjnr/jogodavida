import { describe, expect, it } from "vitest";

import { formatBRL, formatPct, formatPctAbs } from "./format";

describe("format", () => {
  it("formats Brazilian reais", () => {
    // O Intl usa um espaço "não separável" entre R$ e o número.
    expect(formatBRL(1234.5).replace(/\s/g, " ")).toBe("R$ 1.234,50");
  });

  it("formats percentages with sign", () => {
    expect(formatPct(0.0123)).toBe("+1,23%");
    expect(formatPct(-0.005)).toBe("-0,50%");
    expect(formatPct(0)).toBe("0,00%");
    expect(formatPctAbs(-0.0479)).toBe("4,79%");
  });
});
