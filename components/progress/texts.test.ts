import { describe, expect, it } from "vitest";

import { ACHIEVEMENTS, DIVERSIFICATION_BONUSES } from "@/config/progression";
import { computeProgress } from "@/lib/scoring/progress";
import { ptBR } from "@/locales/pt-BR";

describe("progress texts", () => {
  it("every achievement, XP source and bonus has its text", () => {
    const keys: string[] = [
      ...ACHIEVEMENTS.flatMap((id) => [
        `achievement.${id}`,
        `achievement.${id}.how`,
      ]),
      ...computeProgress({
        today: "2026-01-01",
        accountSince: null,
        positions: [],
        contributions: [],
        dividends: [],
      }).items.flatMap((i) => [
        `progress.xp.${i.source}`,
        `progress.xp.${i.source}.rule`,
      ]),
      ...DIVERSIFICATION_BONUSES.map((b) => `building.${b.slug}`),
    ];
    const missing = keys.filter((k) => !(k in ptBR));
    expect(missing).toEqual([]);
  });
});
