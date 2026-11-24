import { describe, expect, it } from "vitest";

import { ptBR } from "@/locales/pt-BR";

import { DEMO_BEATS } from "./story";

describe("demo texts", () => {
  it("has a title and an explanation for every story beat", () => {
    const texts: Record<string, string> = ptBR;
    for (const beat of DEMO_BEATS) {
      expect(texts[`demo.beat.${beat}.title`]).toBeTruthy();
      expect(texts[`demo.beat.${beat}.body`]).toBeTruthy();
    }
  });
});
