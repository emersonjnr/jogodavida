import { describe, expect, it } from "vitest";

import { gradeQuiz, LESSON_PASS, LESSONS } from "@/config/lessons";

import {
  checkAnswer,
  contextText,
  explainCacheKey,
  explainPrompt,
  MENTOR_SYSTEM_PROMPT,
  redact,
  sanitizeEvent,
  SECTOR_LABELS,
} from "./rules";

describe("lessons content", () => {
  it("every lesson has text and a valid 3-question quiz", () => {
    const slugs = new Set<string>();
    for (const lesson of LESSONS) {
      expect(lesson.slug).toMatch(/^[a-z_]{1,40}$/);
      expect(slugs.has(lesson.slug)).toBe(false);
      slugs.add(lesson.slug);
      expect(lesson.body.length).toBeGreaterThan(0);
      expect(lesson.quiz).toHaveLength(3);
      for (const q of lesson.quiz) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(q.why.length).toBeGreaterThan(10);
      }
    }
    expect(LESSON_PASS).toBeLessThanOrEqual(3);
  });

  it("no lesson tells the player to buy a specific asset", () => {
    for (const lesson of LESSONS) {
      const all = [
        ...lesson.body,
        ...lesson.quiz.flatMap((q) => [q.question, ...q.options, q.why]),
      ].join(" ");
      // (opções erradas do quiz podem citar "lucro garantido" de propósito)
      expect(checkAnswer(all)).not.toEqual({ ok: false, reason: "promotion" });
      expect(all).not.toMatch(/\b[A-Z]{4}\d{1,2}\b/);
    }
  });

  it("grades the quiz (missing answers count as wrong)", () => {
    const lesson = LESSONS[0]!;
    const right = lesson.quiz.map((q) => q.answer);
    expect(gradeQuiz(lesson, right)).toBe(3);
    expect(gradeQuiz(lesson, [right[0]!])).toBe(1);
    expect(gradeQuiz(lesson, [])).toBe(0);
  });
});

describe("mentor guardrails", () => {
  it("the system prompt carries the hard rules", () => {
    for (const rule of [
      "Nunca recomende comprar",
      "Nunca prometa",
      "riscos",
      "profissional certificado",
      "fora de finanças",
    ])
      expect(MENTOR_SYSTEM_PROMPT).toContain(rule);
  });

  it("the AI context has percentages only, never reais or tickers", () => {
    const text = contextText({
      level: 4,
      currentStreak: 3,
      hasReserve: true,
      sectors: [
        { sector: "farmer", share: 0.25, change30d: 0.021 },
        { sector: "saver", share: 0.75, change30d: null },
      ],
    });
    expect(text).toContain("25%");
    expect(text).toContain("+2,1% em 30 dias");
    expect(text).toContain("Nível da cidade: 4");
    expect(text.indexOf("reserva")).toBeLessThan(text.indexOf("agro"));
    expect(text).not.toMatch(/R\$|\b[A-Z]{4}\d{1,2}\b/);
  });

  it("blocks answers that push a ticker or promise returns", () => {
    expect(checkAnswer("Compre PETR4 hoje mesmo")).toEqual({
      ok: false,
      reason: "promotion",
    });
    expect(checkAnswer("Eu recomendo MXRF11 para você")).toEqual({
      ok: false,
      reason: "promotion",
    });
    expect(checkAnswer("Esse fundo tem rendimento garantido")).toEqual({
      ok: false,
      reason: "promise",
    });
    expect(checkAnswer("Essa ação vai subir com certeza")).toEqual({
      ok: false,
      reason: "promise",
    });
    expect(
      checkAnswer(
        "Liquidez é a facilidade de resgatar. Investimentos têm riscos.",
      ),
    ).toEqual({ ok: true });
    // alertar contra promessas é permitido (e desejável)
    expect(
      checkAnswer(
        "Desconfie de quem promete rendimento garantido de 5% ao mês.",
      ),
    ).toEqual({ ok: true });
    expect(checkAnswer("Ninguém sabe se a ação vai subir.")).toEqual({
      ok: true,
    });
    // citar um ticker sem mandar comprar é permitido
    expect(checkAnswer("O MXRF11 é um FII de papel.")).toEqual({ ok: true });
  });

  it("redacts money, long numbers and e-mails from the audit log", () => {
    expect(redact("Tenho R$ 12.345,67 e ganho R$5 mil")).toBe(
      "Tenho R$ *** e ganho R$ ***",
    );
    expect(redact("CPF 12345678900 email a.b@c.com em 2026")).toBe(
      "CPF *** email ***@*** em 2026",
    );
  });

  it("only accepts well-formed events and rounds the change for the cache", () => {
    expect(
      sanitizeEvent({ kind: "hack", sector: "farmer", building: "farm" }),
    ).toBeNull();
    expect(
      sanitizeEvent({ kind: "up", sector: "x", building: "farm" }),
    ).toBeNull();
    expect(
      sanitizeEvent({ kind: "up", sector: "farmer", building: "<b>" }),
    ).toBeNull();
    const a = sanitizeEvent({
      kind: "up",
      sector: "farmer",
      building: "farm",
      change: 0.0213,
      ticker: "PETR4",
    });
    const b = sanitizeEvent({
      kind: "up",
      sector: "farmer",
      building: "farm",
      change: 0.0189,
    });
    expect(a).toEqual({
      kind: "up",
      sector: "farmer",
      building: "farm",
      change: 0.02,
    });
    expect(explainCacheKey(a!)).toBe(explainCacheKey(b!));
    expect(explainPrompt(a!)).toContain("+2%");
    expect(Object.keys(SECTOR_LABELS)).toContain(a!.sector);
  });
});

describe("safe answers", () => {
  it("the asset fallback passes its own check and teaches what to evaluate", async () => {
    const { SAFE_FALLBACK, SAFE_FALLBACK_ASSET, mentionsTicker } =
      await import("./rules");
    expect(checkAnswer(SAFE_FALLBACK)).toEqual({ ok: true });
    expect(checkAnswer(SAFE_FALLBACK_ASSET)).toEqual({ ok: true });
    expect(SAFE_FALLBACK_ASSET).toContain("profissional certificado");
    expect(mentionsTicker("Devo comprar PETR4?")).toBe(true);
    expect(mentionsTicker("O que é liquidez?")).toBe(false);
  });
});
