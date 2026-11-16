import { describe, expect, it } from "vitest";

import { ptBR } from "@/locales/pt-BR";
import {
  MODERATION_EXAMPLES,
  moderate,
} from "@/supabase/functions/_shared/moderation.ts";

describe("neighborhood texts", () => {
  it("every error, moderation reason and report reason has its text", () => {
    const codes = [
      "already_member",
      "invalid_code",
      "neighborhood_full",
      "invalid_name",
      "message_too_long",
      "message_rate_limit",
      "unknown",
      ...MODERATION_EXAMPLES.flatMap(([text]) => {
        const r = moderate(text);
        return r.ok ? [] : [`message_${r.reason}`];
      }),
    ];
    const keys = [
      ...codes.map((c) => `hood.error.${c}`),
      ...["promotion", "offensive", "spam", "other"].map(
        (r) => `hood.report.${r}`,
      ),
    ];
    expect(keys.filter((k) => !(k in ptBR))).toEqual([]);
  });
});
