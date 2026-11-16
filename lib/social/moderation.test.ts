import { describe, expect, it } from "vitest";

import {
  MAX_MESSAGE_LENGTH,
  MODERATION_EXAMPLES,
  moderate,
} from "@/supabase/functions/_shared/moderation.ts";

describe("moderate (chat da vizinhança)", () => {
  it.each(MODERATION_EXAMPLES)("%s → %s", (text, expected) => {
    const result = moderate(text);
    if (expected === true) expect(result).toEqual({ ok: true });
    else expect(result).toEqual({ ok: false, reason: expected });
  });

  it("limits the size", () => {
    expect(moderate("a".repeat(MAX_MESSAGE_LENGTH + 1))).toEqual({
      ok: false,
      reason: "too_long",
    });
  });

  it("does not flag innocent words that merely contain a root", () => {
    // "computador" contém "puta" no meio: só bloqueamos palavras que COMEÇAM com a raiz
    expect(moderate("Meu computador travou")).toEqual({ ok: true });
  });
});
