import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { LESSONS } from "@/config/lessons";
import type { Database } from "@/lib/supabase/database.types";

// Fase 6: mentora. O jogador só LÊ as próprias lições e conversas; quem
// escreve é o servidor (que corrige o quiz). Contra o banco dev real.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

async function player() {
  const c = createClient<Database>(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const id = (await c.auth.signInAnonymously()).data.user!.id;
  return { c, id };
}

async function status(error: unknown): Promise<[number, string]> {
  const res = (error as { context?: Response }).context;
  if (!(res instanceof Response)) return [0, ""];
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  return [res.status, body.error ?? ""];
}

describe.skipIf(!url || !key)("RLS: mentor", () => {
  it("lessons are graded by the server; logs and cache are server-only", async () => {
    const [a, b] = await Promise.all([player(), player()]);
    try {
      const lesson = LESSONS[0]!;
      // ninguém se dá uma lição concluída direto no banco
      expect(
        (
          await a.c.from("lesson_completions").insert({
            user_id: a.id,
            lesson_slug: lesson.slug,
            score: 3,
          })
        ).error,
      ).not.toBeNull();
      expect(
        (
          await a.c.from("mentor_messages").insert({
            user_id: a.id,
            role: "assistant",
            content: "forjado",
          })
        ).error,
      ).not.toBeNull();
      const cache = await a.c.from("mentor_cache").select("*");
      expect(cache.data ?? []).toEqual([]);

      // quiz errado: não conta
      const wrong = await a.c.functions.invoke("mentor", {
        body: {
          mode: "lesson",
          slug: lesson.slug,
          answers: lesson.quiz.map((q) => (q.answer + 1) % q.options.length),
        },
      });
      expect(wrong.error).toBeNull();
      expect(wrong.data).toMatchObject({ score: 0, passed: false });
      expect((await a.c.from("lesson_completions").select("*")).data).toEqual(
        [],
      );

      // quiz certo: o servidor registra
      const right = await a.c.functions.invoke("mentor", {
        body: {
          mode: "lesson",
          slug: lesson.slug,
          answers: lesson.quiz.map((q) => q.answer),
        },
      });
      expect(right.data).toMatchObject({ score: 3, passed: true });
      const mine = await a.c.from("lesson_completions").select("lesson_slug");
      expect(mine.data).toEqual([{ lesson_slug: lesson.slug }]);
      // o outro jogador não vê
      expect((await b.c.from("lesson_completions").select("*")).data).toEqual(
        [],
      );

      // lição inexistente / evento malformado são recusados
      const [s1] = await status(
        (
          await a.c.functions.invoke("mentor", {
            body: { mode: "lesson", slug: "nao_existe", answers: [] },
          })
        ).error,
      );
      expect(s1).toBe(400);
      const [s2] = await status(
        (
          await a.c.functions.invoke("mentor", {
            body: { mode: "explain", event: { kind: "x" } },
          })
        ).error,
      );
      expect(s2).toBe(400);
      // pergunta ofensiva nem chega na IA
      const [s3, code3] = await status(
        (
          await a.c.functions.invoke("mentor", {
            body: { mode: "chat", question: "você é uma idiota" },
          })
        ).error,
      );
      expect([s3, code3]).toEqual([400, "offensive"]);

      // explicação do diário: responde (IA ou cache) e fica no log do jogador
      const explained = await a.c.functions.invoke("mentor", {
        body: {
          mode: "explain",
          event: {
            kind: "up",
            sector: "farmer",
            building: "garden",
            change: 0.02,
          },
        },
      });
      if (explained.error) {
        // sem IA disponível (limite do plano grátis): só não pode ser erro nosso
        expect((await status(explained.error))[0]).toBe(503);
      } else {
        expect(typeof explained.data.answer).toBe("string");
        const log = await a.c
          .from("mentor_messages")
          .select("role, mode, content");
        expect(log.data?.map((m) => m.role).sort()).toEqual([
          "assistant",
          "user",
        ]);
      }

      // a vitrine passa a contar a lição (ranking de conhecimento)
      await a.c.functions.invoke("refresh-stats", { body: {} });
      const showcase = await a.c
        .from("public_profiles")
        .select("lessons_done")
        .single();
      expect(showcase.data?.lessons_done).toBe(1);

      // sem login, nada
      const anon = createClient<Database>(url!, key!, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const [s4] = await status(
        (
          await anon.functions.invoke("mentor", {
            body: { mode: "lesson", slug: lesson.slug, answers: [] },
          })
        ).error,
      );
      expect(s4).toBe(401);
    } finally {
      await a.c.rpc("delete_my_account");
      await b.c.rpc("delete_my_account");
    }
  });
});
